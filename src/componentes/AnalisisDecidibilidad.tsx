import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { analizarDecidibilidad } from "../utilidades/analizarDecidibilidad";
import { formatearEtiquetaEstado, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";

interface PropiedadesAnalisisDecidibilidad {
  automata?: DefinicionAutomata;
  traza: TransicionAutomata[];
  versionModelo: "original" | "revised";
}

export default function AnalisisDecidibilidad({
  automata,
  traza,
  versionModelo
}: PropiedadesAnalisisDecidibilidad) {
  if (!automata) {
    return (
      <section className="decidibilidad-vacia" role="status">
        <h3>No hay una definición formal disponible</h3>
        <p>Ejecutá nuevamente la simulación para obtener el autómata seleccionado y su traza.</p>
      </section>
    );
  }

  const analisis = analizarDecidibilidad(automata, traza);
  const etiquetaVersion = versionModelo === "revised" ? "Versión revisada" : "Versión original";

  return (
    <section className="decidibilidad-panel">
      <article className="decidibilidad-problema">
        <div>
          <p className="decidibilidad-kicker">Problema de aceptación para AFD</p>
          <h3>¿El autómata B acepta la palabra w?</h3>
          <p>
            Se analiza el AFD de red de la <strong>{etiquetaVersion.toLowerCase()}</strong>. La simulación no se
            ejecuta nuevamente: se interpretan formalmente el autómata y la traza ya obtenidos.
          </p>
        </div>
        <div className="decidibilidad-entrada" aria-label="Entrada formal del decisor">
          <span>Entrada formal</span>
          <code>⟨B, w⟩</code>
          <small>B = {automata.name}</small>
        </div>
      </article>

      <article className="decidibilidad-palabra">
        <header>
          <div>
            <p className="decidibilidad-kicker">Palabra generada por la simulacion</p>
            <h3>w tiene {analisis.palabra.length} símbolos</h3>
          </div>
          <span>{etiquetaVersion}</span>
        </header>
        <code>
          w = {analisis.palabra.length > 0
            ? analisis.palabra.map(formatearSimboloTransicion).join(" → ")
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
                  <td><code>{formatearSimboloTransicion(paso.simboloLeido)}</code></td>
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
          <code>{analisis.decision}</code>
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
    </section>
  );
}
