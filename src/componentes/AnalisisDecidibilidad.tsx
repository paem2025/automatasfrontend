import { useMemo, useReducer, useState } from "react";
import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { analizarDecidibilidad } from "../utilidades/analizarDecidibilidad";
import { formatearEtiquetaEstado, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";
import {
  estadoInicialPalabraPersonalizada,
  gestionarPalabraPersonalizada
} from "../utilidades/gestionarPalabraPersonalizada";

interface PropiedadesAnalisisDecidibilidad {
  automata?: DefinicionAutomata;
  traza: TransicionAutomata[];
}

type OrigenPalabra = "simulacion" | "personalizada";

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

  const palabraSimulacion = useMemo(
    () => traza.map((transicion) => transicion.symbol),
    [traza]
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
  const palabraAnalizada = origenPalabra === "simulacion"
    ? palabraSimulacion
    : estadoPalabraPersonalizada.palabraAnalizada;
  const analisis = palabraAnalizada === null
    ? null
    : analizarDecidibilidad(automata, palabraAnalizada);

  function agregarSimbolo() {
    if (simboloDisponible) {
      actualizarPalabraPersonalizada({
        tipo: "AGREGAR_SIMBOLO",
        simbolo: simboloDisponible
      });
    }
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
        </div>
        <div className="decidibilidad-entrada" aria-label="Entrada formal del decisor">
          <span>Entrada formal</span>
          <code>⟨B, w⟩</code>
          <small>B = AFD de red</small>
        </div>
      </article>

      <section className="decidibilidad-origen">
        <header>
          <div>
            <p className="decidibilidad-kicker">Origen de la palabra w</p>
            <h3>Elegí qué entrada procesará el decisor</h3>
          </div>
        </header>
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
            onClick={() => setOrigenPalabra("personalizada")}
          >
            Palabra personalizada
          </button>
        </div>

        <div className="decidibilidad-alfabeto">
          <strong>Alfabeto del AFD</strong>
          <code>{`Σ = { ${automata.alphabet.join(", ")} }`}</code>
        </div>

        {origenPalabra === "personalizada" && (
          <div className="constructor-palabra">
            <div className="constructor-palabra-controles">
              <label htmlFor="simbolo-decidibilidad">Símbolo de Σ</label>
              <select
                id="simbolo-decidibilidad"
                value={simboloDisponible}
                onChange={(event) => setSimboloSeleccionado(event.target.value)}
              >
                {automata.alphabet.map((simbolo) => (
                  <option key={simbolo} value={simbolo}>
                    {simbolo}
                  </option>
                ))}
              </select>
              <button type="button" onClick={agregarSimbolo} disabled={!simboloDisponible}>
                Agregar símbolo
              </button>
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
              <button
                className="constructor-palabra-analizar"
                type="button"
                onClick={() => actualizarPalabraPersonalizada({ tipo: "ANALIZAR" })}
              >
                Analizar palabra
              </button>
            </div>
            <p>
              No se admite texto libre: cada símbolo se obtiene dinámicamente de <strong>Σ</strong>.
            </p>
            <code className="constructor-palabra-borrador">
              w = {estadoPalabraPersonalizada.palabraEnEdicion.length > 0
                ? estadoPalabraPersonalizada.palabraEnEdicion.join(" → ")
                : "ε"}
            </code>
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
          <p>Presioná <strong>Analizar palabra</strong> para obtener un nuevo resultado.</p>
        </section>
      ) : <>
      <article className="decidibilidad-palabra">
        <header>
          <div>
            <p className="decidibilidad-kicker">
              {origenPalabra === "simulacion" ? "Palabra generada por la simulación" : "Palabra construida por el usuario"}
            </p>
            <h3>w tiene {analisis.palabra.length} símbolos</h3>
          </div>
        </header>
        <code>
          w = {analisis.palabra.length > 0
            ? analisis.palabra.join(" → ")
            : "ε"}
        </code>
      </article>

      <section className="decidibilidad-ejecucion">
        <header>
          <p className="decidibilidad-kicker">Ejecucion del decisor</p>
          <h3>Procesamiento paso por paso</h3>
        </header>
        <div className="decidibilidad-tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th scope="col">Paso</th>
                <th scope="col">Estado actual</th>
                <th scope="col">Símbolo leído</th>
                <th scope="col">Nuevo estado</th>
              </tr>
            </thead>
            <tbody>
              {analisis.pasos.map((paso) => (
                <tr key={`${paso.paso}-${paso.estadoActual}-${paso.simboloLeido}`}>
                  <td>{paso.paso}</td>
                  <td><code>{formatearEtiquetaEstado(paso.estadoActual)}</code></td>
                  <td>
                    <code>{paso.simboloLeido}</code>
                    <small>{formatearSimboloTransicion(paso.simboloLeido)}</small>
                  </td>
                  <td><code>{formatearEtiquetaEstado(paso.nuevoEstado)}</code></td>
                </tr>
              ))}
              {analisis.pasos.length === 0 && (
                <tr>
                  <td colSpan={4}>La palabra es vacía; se evalúa directamente el estado inicial.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
        <article className={analisis.perteneceAFinales ? "evaluacion-acepta" : "evaluacion-rechaza"}>
          <span>Comparacion final</span>
          <strong>
            {analisis.perteneceAFinales ? "El estado pertenece a F" : "El estado no pertenece a F"}
          </strong>
          <code>{`${analisis.estadoAlcanzado} ${analisis.perteneceAFinales ? "∈" : "∉"} F`}</code>
        </article>
      </section>

      <section className="decidibilidad-terminacion">
        <header>
          <p className="decidibilidad-kicker">¿Por que termina?</p>
          <h3>La cantidad de pasos está acotada por |w|</h3>
        </header>
        <div className="decidibilidad-contadores">
          <article><span>Longitud de w</span><strong>{analisis.palabra.length}</strong><small>símbolos</small></article>
          <article><span>Procesados</span><strong>{analisis.simbolosProcesados}</strong><small>símbolos</small></article>
          <article><span>Pendientes</span><strong>{analisis.simbolosPendientes}</strong><small>símbolos</small></article>
        </div>
        <p>{analisis.conclusionTerminacion}</p>
      </section>

      <section className="complejidad-panel">
        <header>
          <div>
            <p className="decidibilidad-kicker">Análisis de complejidad</p>
            <h3>Dos estrategias para decidir la misma entrada</h3>
          </div>
          <span
            className={analisis.complejidad.resultadosEquivalentes
              ? "complejidad-equivalencia equivalencia-correcta"
              : "complejidad-equivalencia equivalencia-error"}
          >
            {analisis.complejidad.resultadosEquivalentes
              ? "Resultados equivalentes"
              : "Resultados diferentes"}
          </span>
        </header>

        <div className="complejidad-tamanios" aria-label="Tamaño de la entrada formal">
          <article><span>|w| = n</span><strong>{analisis.complejidad.tamanioEntrada.n}</strong><small>símbolos</small></article>
          <article><span>|Q|</span><strong>{analisis.complejidad.tamanioEntrada.estados}</strong><small>estados</small></article>
          <article><span>|Σ|</span><strong>{analisis.complejidad.tamanioEntrada.alfabeto}</strong><small>símbolos</small></article>
          <article><span>|δ| = m</span><strong>{analisis.complejidad.tamanioEntrada.transiciones}</strong><small>transiciones</small></article>
        </div>

        <div
          className={`complejidad-validacion ${analisis.complejidad.validacionAfd.esAfdValido
            ? "validacion-afd-correcta"
            : "validacion-afd-error"}`}
          role="status"
        >
          <div>
            <strong>
              {analisis.complejidad.validacionAfd.esAfdValido
                ? "Definición formal validada"
                : "La definición no cumple todos los requisitos de un AFD"}
            </strong>
            <p>Para cada par (q, a) debe existir exactamente una transición δ(q, a).</p>
          </div>
          <ul>
            <li>Determinista: <strong>{analisis.complejidad.validacionAfd.esDeterminista ? "Sí" : "No"}</strong></li>
            <li>Función δ total: <strong>{analisis.complejidad.validacionAfd.esTotal ? "Sí" : "No"}</strong></li>
            <li>Estados y símbolos válidos: <strong>{analisis.complejidad.validacionAfd.referenciasValidas ? "Sí" : "No"}</strong></li>
          </ul>
        </div>

        <div className="complejidad-estrategias">
          <article className="complejidad-estrategia">
            <div>
              <p className="decidibilidad-kicker">Búsqueda secuencial</p>
              <h4>Lista de transiciones</h4>
              <p>Por cada símbolo recorre candidatos hasta encontrar δ(q, a).</p>
            </div>
            <dl>
              <div><dt>Comparaciones reales</dt><dd>{analisis.complejidad.secuencial.comparaciones}</dd></div>
              <div><dt>Cota de peor caso n·m</dt><dd>{analisis.complejidad.secuencial.cotaSuperiorComparaciones}</dd></div>
              <div><dt>Orden general</dt><dd>{analisis.complejidad.secuencial.orden}</dd></div>
            </dl>
          </article>

          <article className="complejidad-estrategia estrategia-indexada">
            <div>
              <p className="decidibilidad-kicker">Función δ indexada</p>
              <h4>Mapa por (estado, símbolo)</h4>
              <p>Construye el índice una vez y luego realiza una consulta por símbolo.</p>
            </div>
            <dl>
              <div><dt>Construcción del índice</dt><dd>{analisis.complejidad.indexado.entradasConstruidas}</dd></div>
              <div><dt>Consultas realizadas</dt><dd>{analisis.complejidad.indexado.consultas}</dd></div>
              <div><dt>Primera ejecución</dt><dd>{analisis.complejidad.indexado.operacionesPrimeraEjecucion}</dd></div>
              <div><dt>Si se reutiliza el índice</dt><dd>{analisis.complejidad.indexado.operacionesConIndiceReutilizado}</dd></div>
              <div><dt>Orden inicial</dt><dd>{analisis.complejidad.indexado.ordenPrimeraEjecucion}</dd></div>
              <div><dt>Orden al reutilizarlo</dt><dd>{analisis.complejidad.indexado.ordenConIndiceReutilizado}</dd></div>
            </dl>
          </article>
        </div>

        <aside className="complejidad-aclaracion">
          <strong>Cómo interpretar el resultado</strong>
          <p>
            En este AFD concreto, m es constante y ambas estrategias crecen linealmente al aumentar |w|.
            En el problema general A<sub>AFD</sub>, B también forma parte de la entrada: m puede variar y la
            comparación es {analisis.complejidad.secuencial.orden} frente a {analisis.complejidad.indexado.ordenPrimeraEjecucion}.
            Para una sola palabra corta, construir el índice puede costar más que recorrer la lista; su ventaja
            aparece con entradas mayores o cuando el mismo índice se reutiliza. Los conteos mostrados provienen
            de esta ejecución y no son tiempos estimados.
          </p>
        </aside>
      </section>

      <section className={`decidibilidad-conclusion decision-${analisis.decision.toLowerCase()}`}>
        <div>
          <p className="decidibilidad-kicker">Conclusion</p>
          <h3>{analisis.decision}</h3>
          <p>
            Rechazar una palabra no significa que el problema sea indecidible. En ambos resultados el procedimiento
            finaliza y responde.
          </p>
        </div>
        <dl>
          <div><dt>Se detuvo</dt><dd>{analisis.seDetuvo ? "Sí" : "No"}</dd></div>
          <div><dt>Produjo una respuesta</dt><dd>{analisis.produjoRespuesta ? "Sí" : "No"}</dd></div>
          <div><dt>Decisión</dt><dd>{analisis.decision}</dd></div>
          <div><dt>Resultado teórico</dt><dd>{analisis.decidible ? "PROBLEMA DECIDIBLE" : "NO DETERMINADO"}</dd></div>
        </dl>
      </section>
      </>}
    </section>
  );
}
