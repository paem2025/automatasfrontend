import { useMemo, useReducer, useState } from "react";
import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { analizarDecidibilidad } from "../utilidades/analizarDecidibilidad";
import { formatearEtiquetaEstado, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";
import {
  estadoInicialPalabraPersonalizada,
  gestionarPalabraPersonalizada
} from "../utilidades/gestionarPalabraPersonalizada";
import ModalEmergente from "./ModalEmergente";
import { ResumenComplejidad } from "./ResumenComplejidad";

interface PropiedadesAnalisisDecidibilidad {
  automata?: DefinicionAutomata;
  traza: TransicionAutomata[];
}

type OrigenPalabra = "simulacion" | "personalizada";
type VistaDetalle = "constructor" | "ejecucion" | "terminacion" | "complejidad" | "formulas" | null;

export default function AnalisisDecidibilidad({
  automata,
  traza
}: PropiedadesAnalisisDecidibilidad) {
  const [origenPalabra, setOrigenPalabra] = useState<OrigenPalabra>("simulacion");
  const [estadoPalabraPersonalizada, actualizarPalabraPersonalizada] = useReducer(
    gestionarPalabraPersonalizada,
    estadoInicialPalabraPersonalizada
  );
  const [simboloSeleccionado, setSimboloSeleccionado] = useState(automata?.alphabet[0] ?? "");
  const [vistaDetalle, setVistaDetalle] = useState<VistaDetalle>(null);

  const palabraSimulacion = useMemo(
    () => traza.map((transicion) => transicion.symbol),
    [traza]
  );
  const palabraAnalizada = origenPalabra === "simulacion"
    ? palabraSimulacion
    : estadoPalabraPersonalizada.palabraAnalizada;
  const analisis = useMemo(
    () => automata && palabraAnalizada !== null ? analizarDecidibilidad(automata, palabraAnalizada) : null,
    [automata, palabraAnalizada]
  );

  if (!automata) {
    return (
      <section className="decidibilidad-vacia" role="status">
        <h3>No hay una definición formal disponible</h3>
        <p>Ejecutá nuevamente la simulación para obtener el autómata seleccionado y su traza.</p>
      </section>
    );
  }

  const simboloDisponible = automata.alphabet.includes(simboloSeleccionado)
    ? simboloSeleccionado
    : automata.alphabet[0] ?? "";

  function agregarSimbolo() {
    if (simboloDisponible) {
      actualizarPalabraPersonalizada({
        tipo: "AGREGAR_SIMBOLO",
        simbolo: simboloDisponible
      });
    }
  }

  function seleccionarPalabraPersonalizada() {
    setOrigenPalabra("personalizada");
    setVistaDetalle("constructor");
  }

  function analizarPalabraPersonalizada() {
    actualizarPalabraPersonalizada({ tipo: "ANALIZAR" });
    setVistaDetalle(null);
  }

  return (
    <section className="decidibilidad-panel">
      <article className="decidibilidad-problema">
        <div>
          <p className="decidibilidad-kicker">Problema de aceptación para AFD</p>
          <h3>¿El autómata B acepta la palabra w?</h3>
          <p>
            Se analiza el AFD de red utilizado por el sistema. {origenPalabra === "simulacion"
              ? "La simulación no se ejecuta nuevamente: su traza aporta los símbolos de w y el decisor vuelve a procesarlos desde el estado inicial."
              : "El decisor procesa desde el estado inicial la palabra construida con símbolos de su alfabeto, sin recalcular reglas de red."}
          </p>
          <code className="decidibilidad-lenguaje">
            A<sub>AFD</sub> = {"{ ⟨B, w⟩ | B es un AFD y B acepta w }"}
          </code>
        </div>
        <div className="decidibilidad-entrada" aria-label="Entrada formal del decisor">
          <span>Entrada formal</span>
          <code>⟨B, w⟩</code>
          <small>B = AFD de red</small>
        </div>
      </article>

      <section className="decidibilidad-origen decidibilidad-origen-compacto">
        <div>
          <p className="decidibilidad-kicker">Origen de la palabra w</p>
          <h3>Elegí qué entrada procesará el decisor</h3>
        </div>
        <div className="decidibilidad-modos" role="group" aria-label="Origen de la palabra">
          <button
            className={origenPalabra === "simulacion" ? "is-active" : ""}
            type="button"
            onClick={() => setOrigenPalabra("simulacion")}
          >
            Palabra de la simulación actual
          </button>
          <button
            className={origenPalabra === "personalizada" ? "is-active" : ""}
            type="button"
            onClick={seleccionarPalabraPersonalizada}
          >
            Palabra personalizada
          </button>
        </div>
        {origenPalabra === "personalizada" && (
          <div className="palabra-personalizada-resumen">
            <code>
              w = {estadoPalabraPersonalizada.palabraEnEdicion.length > 0
                ? estadoPalabraPersonalizada.palabraEnEdicion.join(" → ")
                : "ε"}
            </code>
            <button type="button" onClick={() => setVistaDetalle("constructor")}>
              Construir o editar palabra
            </button>
          </div>
        )}
      </section>

      {analisis === null ? (
        <section className="decidibilidad-pendiente" role="status">
          <p className="decidibilidad-kicker">Análisis pendiente</p>
          <h3>
            {estadoPalabraPersonalizada.resultadoDesactualizado
              ? "Palabra modificada"
              : "La palabra todavía no fue analizada"}
          </h3>
          <p>Construí la entrada y presioná <strong>Analizar palabra</strong> para obtener un nuevo resultado.</p>
          <button className="detalle-analisis-boton" type="button" onClick={() => setVistaDetalle("constructor")}>
            Abrir constructor de palabra
          </button>
        </section>
      ) : <>
      <section className="decidibilidad-resultado-resumen">
        <article className="decidibilidad-palabra decidibilidad-palabra-compacta">
          <div>
            <p className="decidibilidad-kicker">
              {origenPalabra === "simulacion" ? "Palabra generada por la simulación" : "Palabra construida por el usuario"}
            </p>
            <h3>w tiene {analisis.palabra.length} símbolos</h3>
          </div>
          <code>
            w = {analisis.palabra.length > 0
              ? analisis.palabra.join(" → ")
              : "ε"}
          </code>
        </article>

        <article className={`decidibilidad-decision-resumen decision-${analisis.entradaValida ? analisis.decision.toLowerCase() : "invalida"}`}>
          <p className="decidibilidad-kicker">Resultado de la instancia</p>
          <h3>{analisis.decision}</h3>
          <strong>
            {!analisis.entradaValida
              ? "La entrada no es una codificación válida de A_AFD"
              : !analisis.procesamientoCompleto
                ? "La ejecución no consumió toda w"
                : `${analisis.estadoAlcanzado} ${analisis.perteneceAFinales ? "∈" : "∉"} F`}
          </strong>
          <small>A<sub>AFD</sub>: {analisis.problemaDecidible ? "PROBLEMA DECIDIBLE" : "NO DETERMINADO"}</small>
        </article>
      </section>

      <section className="decidibilidad-evaluacion">
        <article>
          <span>Estado inicial</span>
          <strong>{formatearEtiquetaEstado(analisis.estadoInicial)}</strong>
          <code>{analisis.estadoInicial}</code>
        </article>
        <article>
          <span>Estado alcanzado</span>
          <strong>{formatearEtiquetaEstado(analisis.estadoAlcanzado)}</strong>
          <code>{analisis.estadoAlcanzado}</code>
        </article>
        <article>
          <span>Conjunto F</span>
          <strong>{`{${analisis.estadosFinales.map(formatearEtiquetaEstado).join(", ")}}`}</strong>
          <code>{`{${analisis.estadosFinales.join(", ")}}`}</code>
        </article>
        <article className={analisis.perteneceAFinales === null ? "evaluacion-invalida" : analisis.perteneceAFinales ? "evaluacion-acepta" : "evaluacion-rechaza"}>
          <span>Comparación final</span>
          <strong>
            {analisis.perteneceAFinales === null
              ? "No corresponde comparar con F"
              : analisis.perteneceAFinales ? "El estado pertenece a F" : "El estado no pertenece a F"}
          </strong>
          <code>
            {!analisis.entradaValida
              ? "⟨B, w⟩ ∉ A_AFD por entrada inválida"
              : analisis.perteneceAFinales === null
                ? "w no fue procesada completamente"
                : `${analisis.estadoAlcanzado} ${analisis.perteneceAFinales ? "∈" : "∉"} F`}
          </code>
        </article>
      </section>

      <section className="decidibilidad-acciones" aria-label="Detalles del análisis">
        <button type="button" onClick={() => setVistaDetalle("ejecucion")}>
          Ver ejecución del decisor
          <small>{analisis.cantidadPasos} pasos procesados</small>
        </button>
        <button type="button" onClick={() => setVistaDetalle("terminacion")}>
          ¿Por qué termina?
          <small>{analisis.simbolosPendientes} símbolos pendientes</small>
        </button>
        <button type="button" onClick={() => setVistaDetalle("complejidad")}>
          Ver análisis de complejidad
          <small>Cuánto trabajo cuesta encontrar las reglas</small>
        </button>
      </section>
      </>}

      <ModalEmergente
        open={vistaDetalle === "constructor"}
        title="Construir palabra personalizada"
        subtitle="Elegí símbolos de Σ y analizá la palabra cuando esté lista."
        size="lg"
        onClose={() => setVistaDetalle(null)}
      >
        <div className="constructor-palabra">
          <div className="decidibilidad-alfabeto">
            <strong>Alfabeto del AFD</strong>
            <code>{`Σ = { ${automata.alphabet.join(", ")} }`}</code>
          </div>
          <div className="constructor-palabra-controles">
            <label htmlFor="simbolo-decidibilidad">Símbolo de Σ</label>
            <select
              id="simbolo-decidibilidad"
              value={simboloDisponible}
              onChange={(event) => setSimboloSeleccionado(event.target.value)}
            >
              {automata.alphabet.map((simbolo) => (
                <option key={simbolo} value={simbolo}>{simbolo}</option>
              ))}
            </select>
            <button type="button" onClick={agregarSimbolo} disabled={!simboloDisponible}>Agregar símbolo</button>
            <button
              type="button"
              onClick={() => actualizarPalabraPersonalizada({ tipo: "QUITAR_ULTIMO" })}
              disabled={estadoPalabraPersonalizada.palabraEnEdicion.length === 0}
            >
              Quitar último
            </button>
            <button
              type="button"
              onClick={() => actualizarPalabraPersonalizada({ tipo: "LIMPIAR" })}
              disabled={estadoPalabraPersonalizada.palabraEnEdicion.length === 0}
            >
              Limpiar
            </button>
            <button className="constructor-palabra-analizar" type="button" onClick={analizarPalabraPersonalizada}>
              Analizar palabra
            </button>
          </div>
          <p>No se admite texto libre: cada símbolo se obtiene dinámicamente de <strong>Σ</strong>.</p>
          <code className="constructor-palabra-borrador">
            w = {estadoPalabraPersonalizada.palabraEnEdicion.length > 0
              ? estadoPalabraPersonalizada.palabraEnEdicion.join(" → ")
              : "ε"}
          </code>
        </div>
      </ModalEmergente>

      {analisis && <>
        <ModalEmergente
          open={vistaDetalle === "ejecucion"}
          title="Ejecución del decisor"
          subtitle="Aplicación de δ para cada símbolo de la palabra."
          size="lg"
          onClose={() => setVistaDetalle(null)}
        >
          <section className="decidibilidad-ejecucion detalle-analisis-contenido">
            <header>
              <p className="decidibilidad-kicker">Procesamiento paso por paso</p>
              <h3>De {formatearEtiquetaEstado(analisis.estadoInicial)} a {formatearEtiquetaEstado(analisis.estadoAlcanzado)}</h3>
            </header>
            {!analisis.entradaValida && (
              <aside className="complejidad-aclaracion">
                <strong>Instancia formal inválida</strong>
                <p>La traza parcial se muestra solamente para diagnóstico. El decisor rechaza la codificación durante su validación, sin decidir mediante pertenencia a F.</p>
              </aside>
            )}
            <div className="decidibilidad-tabla-contenedor">
              <table>
                <thead><tr><th>Paso</th><th>Estado actual</th><th>Símbolo leído</th><th>Nuevo estado</th></tr></thead>
                <tbody>
                  {analisis.pasos.map((paso) => (
                    <tr key={`${paso.paso}-${paso.estadoActual}-${paso.simboloLeido}`}>
                      <td>{paso.paso}</td>
                      <td><code>{formatearEtiquetaEstado(paso.estadoActual)}</code></td>
                      <td><code>{paso.simboloLeido}</code><small>{formatearSimboloTransicion(paso.simboloLeido)}</small></td>
                      <td><code>{formatearEtiquetaEstado(paso.nuevoEstado)}</code></td>
                    </tr>
                  ))}
                  {analisis.pasos.length === 0 && <tr><td colSpan={4}>La palabra es vacía; se evalúa directamente el estado inicial.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </ModalEmergente>

        <ModalEmergente
          open={vistaDetalle === "terminacion"}
          title="¿Por qué termina?"
          subtitle="Justificación de terminación y decidibilidad."
          size="md"
          onClose={() => setVistaDetalle(null)}
        >
          <section className="decidibilidad-terminacion detalle-analisis-contenido">
            <h3>{analisis.entradaValida ? "La cantidad de pasos está acotada por |w|" : "La validación también termina"}</h3>
            <div className="decidibilidad-contadores">
              <article><span>Longitud de w</span><strong>{analisis.palabra.length}</strong><small>símbolos</small></article>
              <article><span>Procesados</span><strong>{analisis.simbolosProcesados}</strong><small>símbolos</small></article>
              <article><span>Pendientes</span><strong>{analisis.simbolosPendientes}</strong><small>símbolos</small></article>
            </div>
            <p>{analisis.conclusionTerminacion}</p>
            <aside className="complejidad-aclaracion">
              <strong>Propiedad del problema A<sub>AFD</sub></strong>
              <p>
                Se detuvo: <strong>{analisis.seDetuvo ? "Sí" : "No"}</strong>. Procesó toda w: <strong>{analisis.procesamientoCompleto ? "Sí" : "No"}</strong>. Produjo una decisión de pertenencia: <strong>{analisis.produjoRespuesta ? "Sí" : "No"}</strong>.
                {!analisis.entradaValida
                  ? ` La respuesta fue ${analisis.decision} porque la entrada no es una codificación válida.`
                  : ` La respuesta fue ${analisis.decision}.`}
              </p>
            </aside>
          </section>
        </ModalEmergente>

        <ModalEmergente
          key={vistaDetalle === "formulas" ? "formulas" : "resumen"}
          open={vistaDetalle === "complejidad" || vistaDetalle === "formulas"}
          title={vistaDetalle === "formulas" ? "Fórmulas y detalles" : "Análisis de complejidad"}
          size={vistaDetalle === "formulas" ? "xl" : "md"}
          onClose={() => setVistaDetalle(null)}
        >
          {vistaDetalle !== "formulas" ? (
            <ResumenComplejidad analisis={analisis} mostrarFormulas={() => setVistaDetalle("formulas")} />
          ) : (
          <section className="complejidad-panel detalle-analisis-contenido">
            <button type="button" className="detalle-analisis-boton complejidad-volver" onClick={() => setVistaDetalle("complejidad")}>
              Volver al resumen
            </button>
            <header>
              <div><p className="decidibilidad-kicker">Dos estrategias, una misma decisión</p><h3>Costos medidos sobre esta entrada</h3></div>
              <span className={analisis.complejidad.resultadosEquivalentes ? "complejidad-equivalencia equivalencia-correcta" : "complejidad-equivalencia equivalencia-error"}>
                {analisis.complejidad.resultadosEquivalentes ? "Resultados equivalentes" : "Resultados diferentes"}
              </span>
            </header>
            <div className="complejidad-tamanios">
              <article><span>|w| = n</span><strong>{analisis.complejidad.tamanioEntrada.n}</strong><small>símbolos</small></article>
              <article><span>|Q|</span><strong>{analisis.complejidad.tamanioEntrada.estados}</strong><small>estados</small></article>
              <article><span>|Σ|</span><strong>{analisis.complejidad.tamanioEntrada.alfabeto}</strong><small>símbolos</small></article>
              <article><span>|δ| = m</span><strong>{analisis.complejidad.tamanioEntrada.transiciones}</strong><small>transiciones</small></article>
            </div>
            <div className={`complejidad-validacion ${analisis.entradaValida ? "validacion-afd-correcta" : "validacion-afd-error"}`} role="status">
              <div>
                <strong>{analisis.complejidad.validacionAfd.esAfdValido && analisis.entradaValida ? "Definición formal e instancia validadas" : "La instancia no cumple todos los requisitos de A_AFD"}</strong>
                <p>Para cada par (q, a) debe existir exactamente una transición δ(q, a), y cada símbolo de w debe pertenecer a Σ.</p>
              </div>
              <ul>
                <li>Determinista: <strong>{analisis.complejidad.validacionAfd.esDeterminista ? "Sí" : "No"}</strong></li>
                <li>Función δ total: <strong>{analisis.complejidad.validacionAfd.esTotal ? "Sí" : "No"}</strong></li>
                <li>Referencias válidas: <strong>{analisis.complejidad.validacionAfd.referenciasValidas ? "Sí" : "No"}</strong></li>
                <li>w ∈ Σ*: <strong>{analisis.erroresEntrada.some((error) => error.startsWith("w contiene")) ? "No" : "Sí"}</strong></li>
                {analisis.erroresEntrada.map((error) => <li key={error}>{error}</li>)}
              </ul>
            </div>
            <div className="complejidad-estrategias">
              <article className="complejidad-estrategia">
                <div><p className="decidibilidad-kicker">Búsqueda secuencial</p><h4>Lista de transiciones</h4><p>Recorre candidatos hasta encontrar δ(q, a).</p></div>
                <dl><div><dt>Comparaciones reales</dt><dd>{analisis.complejidad.secuencial.comparaciones}</dd></div><div><dt>Cota n·m</dt><dd>{analisis.complejidad.secuencial.cotaSuperiorComparaciones}</dd></div><div><dt>Peor caso</dt><dd>{analisis.complejidad.secuencial.orden}</dd></div></dl>
              </article>
              <article className="complejidad-estrategia estrategia-indexada">
                <div><p className="decidibilidad-kicker">Función δ indexada</p><h4>Mapa por (estado, símbolo)</h4><p>Construye el índice y realiza una consulta por símbolo.</p></div>
                <dl><div><dt>Construcción</dt><dd>{analisis.complejidad.indexado.entradasConstruidas}</dd></div><div><dt>Consultas</dt><dd>{analisis.complejidad.indexado.consultas}</dd></div><div><dt>Primera ejecución esperada</dt><dd>{analisis.complejidad.indexado.ordenPrimeraEjecucion}</dd></div><div><dt>Índice reutilizado</dt><dd>{analisis.complejidad.indexado.ordenConIndiceReutilizado} esperado</dd></div><div><dt>Memoria adicional</dt><dd>{analisis.complejidad.indexado.memoriaAdicional}</dd></div></dl>
              </article>
            </div>
            <aside className="complejidad-aclaracion"><strong>Cómo interpretarlo</strong><p>La lista tiene peor caso O(n·m). El mapa supone consultas {analisis.complejidad.indexado.supuestoAcceso}, por eso construirlo y procesar w cuesta O(m+n) esperado. Ambas estrategias guardan la traza común O(n), y el mapa agrega O(m) de memoria. Si N = |⟨B,w⟩|, entonces n,m ≤ N: la estrategia secuencial queda acotada por O(N²) y la indexada por O(N) esperado bajo el modelo RAM. En la instancia actual B queda fijo, m es constante y ambos recorridos son lineales respecto de n.</p></aside>
          </section>
          )}
        </ModalEmergente>
      </>}
    </section>
  );
}
