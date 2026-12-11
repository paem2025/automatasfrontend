import { useId, useMemo, useState } from "react";
import type { DefinicionAutomata } from "../tipos/simulacion";
import { compararAutomatas } from "../utilidades/compararAutomatas";
import { crearVarianteRed, type TipoVarianteRed } from "../utilidades/variantesRed";
import ModalEmergente from "./ModalEmergente";
import "./verificacionModelo.css";

type ResultadoComparacion = ReturnType<typeof compararAutomatas>;
type Detalle = "recorrido" | "reduccion" | null;

const conjunto = (estados: string[]) => estados.length ? `{${estados.join(", ")}}` : "∅";
const mensajeError = (error: unknown) => error instanceof Error ? error.message : "No se pudo comparar el modelo seleccionado.";

export default function VerificacionModelo({ automata }: { automata: DefinicionAutomata }) {
  // Una nueva definición invalida cualquier comparación, aunque conserve el mismo id.
  return <ContenidoVerificacion key={JSON.stringify(automata)} automata={automata} />;
}

function ContenidoVerificacion({ automata }: { automata: DefinicionAutomata }) {
  const selectorId = useId();
  const [tipo, elegirTipo] = useState<TipoVarianteRed>("retornoIncorrecto");
  const [resultado, guardarResultado] = useState<ResultadoComparacion | null>(null);
  const [error, guardarError] = useState<string | null>(null);
  const [detalle, elegirDetalle] = useState<Detalle>(null);
  const [pasoActual, elegirPaso] = useState(0);
  const construccion = useMemo(() => {
    try {
      return { variante: crearVarianteRed(automata, tipo), error: null };
    } catch (causa) {
      return { variante: null, error: mensajeError(causa) };
    }
  }, [automata, tipo]);
  const variante = construccion.variante;

  function cambiarVariante(nuevoTipo: TipoVarianteRed) {
    elegirTipo(nuevoTipo);
    guardarResultado(null);
    guardarError(null);
    elegirDetalle(null);
    elegirPaso(0);
  }

  function comparar() {
    if (!variante) return;
    try {
      guardarResultado(compararAutomatas(automata, variante));
      guardarError(null);
      elegirPaso(0);
    } catch (causa) {
      guardarResultado(null);
      guardarError(mensajeError(causa));
    }
  }

  return (
    <section className="verificacion-modelo" aria-label="Comparación formal de autómatas de red">
      <div className="vm-introduccion">
        <h3>¿Una modificación cambia las palabras que acepta el AFD?</h3>
        <p>A es el modelo de red actual. B es una variante de prueba. La comparación usa sus definiciones completas, no sólo el recorrido de la simulación.</p>
        <p>La variante introduce un cambio deliberado para comprobar si el verificador lo detecta; no describe un defecto del modelo actual.</p>
      </div>
      <div className="vm-controles">
        <label htmlFor={selectorId}>Variante B
          <select id={selectorId} value={tipo} onChange={evento => cambiarVariante(evento.target.value as TipoVarianteRed)}>
            <option value="retornoIncorrecto">Aceptar un gateway de retorno incorrecto</option>
            <option value="renombrado">Cambiar sólo los nombres de los estados</option>
          </select>
        </label>
        <button type="button" className="hub-button vm-comparar" onClick={comparar} disabled={!variante}>Comparar</button>
      </div>
      <div className="vm-modelos">
        <article className="vm-modelo">
          <h4>A · Modelo actual</h4>
          <p>Estados de aceptación</p>
          <code>F<sub>A</sub> = {conjunto(automata.finalStates)}</code>
          {tipo === "retornoIncorrecto" && variante && <div className="vm-transicion"><p>Transición original</p><code>δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qError</code></div>}
        </article>
        <article className="vm-modelo vm-variante">
          <h4>B · Variante de prueba</h4>
          <p>{tipo === "retornoIncorrecto" ? "Se cambia una transición de rechazo por aceptación. Q, Σ y F se conservan." : "Se renombran los estados y sus referencias; los símbolos y conexiones se conservan."}</p>
          {variante && <code>F<sub>B</sub> = {conjunto(variante.finalStates)}</code>}
          {tipo === "retornoIncorrecto" && variante && <div className="vm-transicion"><p>Regresión deliberada</p><code>δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qFinal</code></div>}
        </article>
      </div>
      {(error || construccion.error) && <p className="vm-alerta" role="alert">{error || construccion.error}</p>}
      <div aria-live="polite" aria-atomic="true">
        {!resultado && <p className="vm-pendiente">Elegí una variante y presioná «Comparar». Todavía no se ejecutó la comprobación.</p>}
        {resultado && <section className={`vm-resultado ${resultado.equivalentes ? "vm-equivalentes" : "vm-diferencia"}`} aria-label="Resultado de la comparación">
          <h3>{resultado.equivalentes ? "Modelos equivalentes" : "Diferencia encontrada"}</h3>
          {resultado.equivalentes
            ? <p>A y B aceptan exactamente las mismas palabras. La exploración de los pares alcanzables terminó sin encontrar un par donde sólo uno acepte.</p>
            : <>
              <p>La búsqueda encontró una palabra que sólo uno de los modelos acepta.</p>
              <div className="vm-palabra" aria-label="Palabra testigo">
                <b>w =</b>{resultado.palabraTestigo?.length
                  ? resultado.palabraTestigo.map((simbolo, indice) => <span className="vm-simbolo" key={`${indice}-${simbolo}`}>{indice > 0 && <span aria-hidden="true">→ </span>}<code>{simbolo}</code></span>)
                  : <code>ε (palabra vacía)</code>}
              </div>
              <div className="vm-decisiones">
                <p>A termina en <code>{resultado.final?.estadoA}</code>: <strong>{resultado.aceptaA ? "ACEPTAR" : "RECHAZAR"}</strong></p>
                <p>B termina en <code>{resultado.final?.estadoB}</code>: <strong>{resultado.aceptaB ? "ACEPTAR" : "RECHAZAR"}</strong></p>
              </div>
              {tipo === "retornoIncorrecto" && <>
                <p className="vm-explicacion">B acepta el evento de gateway de retorno incorrecto que A rechaza. El algoritmo descubrió esta palabra a partir de las transiciones; no recibió un testigo prefijado. La comparación no infiere direcciones IP ni demuestra que sea la traza de tu última simulación.</p>
                <p className="vm-explicacion">Ejemplo reproducible con el modelo de red actual: «Caso con error» configura PC2 con gateway 10.0.0.254 en lugar de Router1 eth1 (10.0.0.1). El backend genera la palabra completa que distingue A de esta variante B.</p>
              </>}
            </>}
        </section>}
      </div>
      <div className="vm-acciones">
        {resultado && !resultado.equivalentes && <button type="button" className="hub-button" onClick={() => { elegirPaso(0); elegirDetalle("recorrido"); }}>Ver diferencia paso a paso</button>}
        <button type="button" className="hub-button" onClick={() => elegirDetalle("reduccion")}>Por qué es una reducción</button>
      </div>
      <p className="vm-alcance">Se compara el lenguaje del modelo, no se vuelve a simular la red. La equivalencia no demuestra por sí sola que las reglas de IP, máscara o gateway sean correctas.</p>

      <ModalEmergente open={detalle === "recorrido"} title="La misma palabra, dos resultados" subtitle="Cada símbolo se aplica a los dos AFD. La decisión corresponde al final de la palabra." size="lg" onClose={() => elegirDetalle(null)}>
        {resultado && !resultado.equivalentes && variante && <RecorridoComparacion automata={automata} variante={variante} resultado={resultado} pasoActual={pasoActual} elegirPaso={elegirPaso} />}
      </ModalEmergente>
      <ModalEmergente open={detalle === "reduccion"} title="De equivalencia a vaciedad" subtitle="Transformamos una pregunta sobre dos AFD en una pregunta sobre el lenguaje de un tercero." size="lg" onClose={() => elegirDetalle(null)}>
        <div className="verificacion-modelo vm-teoria">
          <div className="vm-formula">L(A) = L(B) ⇔ L(C) = ∅</div>
          <ol>
            <li><strong>Pregunta original:</strong> ¿A y B aceptan exactamente las mismas palabras?</li>
            <li><strong>Construcción de C:</strong> cada estado es un par de estados, uno de A y otro de B. Al leer un símbolo, ambos avanzan con sus propias transiciones.</li>
            <li><strong>Aceptación en C:</strong> un par es de aceptación cuando <em>exactamente uno</em> de sus estados pertenece a su conjunto F.</li>
            <li><strong>Pregunta transformada:</strong> ¿Está vacío L(C)? Buscamos si hay algún estado de aceptación de C alcanzable desde su inicio. Si lo hay, L(C) no está vacío, los modelos no son equivalentes y reconstruimos una palabra testigo. Si no lo hay, L(C) está vacío y los modelos son equivalentes.</li>
          </ol>
          <div className="vm-definicion">
            <p>Q<sub>C</sub> = Q<sub>A</sub> × Q<sub>B</sub></p>
            <p>Σ<sub>C</sub> = Σ<sub>A</sub> = Σ<sub>B</sub> (ambos modelos comparten el alfabeto)</p>
            <p>Inicio de C: (q₀<sup>A</sup>, q₀<sup>B</sup>)</p>
            <p>δ<sub>C</sub>((a, b), s) = (δ<sub>A</sub>(a, s), δ<sub>B</sub>(b, s))</p>
            <p>F<sub>C</sub> = (F<sub>A</sub> × (Q<sub>B</sub> ∖ F<sub>B</sub>)) ∪ ((Q<sub>A</sub> ∖ F<sub>A</sub>) × F<sub>B</sub>)</p>
          </div>
          <p><strong>Por qué conserva la respuesta:</strong> por construcción, cada par representa lo que alcanzan A y B leyendo la misma palabra. C acepta precisamente las palabras donde sus decisiones difieren.</p>
          <p><strong>Qué se reduce:</strong> la transformación computable toma las definiciones de A y B y define C, cuyo lenguaje es su diferencia simétrica.</p>
          <p><strong>Cómo se ejecuta:</strong> el código combina la construcción implícita del producto con la prueba de vaciedad mediante alcanzabilidad. Genera pares al avanzar, registra los ya descubiertos y se detiene si encuentra una diferencia; no materializa todo C ni prueba todas las palabras una por una.</p>
          <p><strong>Por qué termina:</strong> hay una cantidad finita de pares de estados y cada par se visita una sola vez.</p>
          <p className="vm-aviso">Que C acepte significa «hay una diferencia entre los modelos». No significa «el paquete fue entregado».</p>
        </div>
      </ModalEmergente>
    </section>
  );
}

function RecorridoComparacion({ automata, variante, resultado, pasoActual, elegirPaso }: {
  automata: DefinicionAutomata;
  variante: DefinicionAutomata;
  resultado: ResultadoComparacion;
  pasoActual: number;
  elegirPaso: (paso: number) => void;
}) {
  const paso = pasoActual === 0 ? null : resultado.pasos[pasoActual - 1];
  const par = paso ? paso.hasta : resultado.inicial;
  const termino = pasoActual === resultado.pasos.length;
  const enFA = automata.finalStates.includes(par.estadoA);
  const enFB = variante.finalStates.includes(par.estadoB);
  return <div className="verificacion-modelo vm-recorrido">
    <div className="vm-navegacion">
      <button type="button" className="hub-button" onClick={() => elegirPaso(pasoActual - 1)} disabled={pasoActual === 0}>Anterior</button>
      <p aria-live="polite">{pasoActual === 0 ? "Inicio" : `Paso ${pasoActual}`} · {pasoActual} de {resultado.pasos.length} símbolos leídos</p>
      <button type="button" className="hub-button" onClick={() => elegirPaso(pasoActual + 1)} disabled={termino}>Siguiente</button>
    </div>
    <p className="vm-lectura">{paso ? <>Símbolo leído: <code>{paso.simbolo}</code></> : "Los autómatas están en sus estados iniciales. Aún no se leyó ningún símbolo."}</p>
    <div className="vm-modelos">
      {[{ nombre: "A · Modelo actual", estado: par.estadoA, anterior: paso?.desde.estadoA, enF: enFA, finales: automata.finalStates }, { nombre: "B · Variante", estado: par.estadoB, anterior: paso?.desde.estadoB, enF: enFB, finales: variante.finalStates }].map(modelo => <article className="vm-modelo" key={modelo.nombre}>
        <h4>{modelo.nombre}</h4>
        <p className="vm-estado">{modelo.anterior && <><code>{modelo.anterior}</code><span aria-hidden="true"> → </span></>}<code>{modelo.estado}</code></p>
        <p><code>F = {conjunto(modelo.finales)}</code></p>
        <p>Pertenece a F: <strong>{modelo.enF ? "Sí" : "No"}</strong></p>
        {termino && <p className={modelo.enF ? "vm-acepta" : "vm-rechaza"}><strong>{modelo.enF ? "ACEPTAR" : "RECHAZAR"}</strong></p>}
      </article>)}
    </div>
    <div className="vm-par">
      <h4>Estado de C: <code>({par.estadoA}, {par.estadoB})</code></h4>
      <p>{termino ? "La palabra terminó. " : "La palabra todavía no terminó. "}{enFA !== enFB ? "Este par pertenece a F de C: sólo uno de los modelos está en un estado de aceptación." : "Este par no pertenece a F de C: ambos coinciden en su pertenencia a F."}</p>
    </div>
    {!termino && <p className="vm-aviso">Estar fuera de F en un paso intermedio no es un rechazo definitivo. Se decide después de leer toda la palabra.</p>}
    {termino && <p className="vm-aviso">C acepta esta palabra: demuestra una diferencia entre los dos modelos.</p>}
  </div>;
}
