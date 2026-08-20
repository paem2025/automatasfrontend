import { useState } from "react";
import { AnalisisLenguajeAutomata, DefinicionAutomata, TransicionDefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { formatearEstadoAutomata, formatearTransicionAutomata, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";
import AutomataResultadoFormal from "./AutomataResultadoFormal";
import GrafoAutomata from "./GrafoAutomata";

interface PropiedadesRecorridoAutomata {
  automata?: DefinicionAutomata;
  title: string;
  transitions: TransicionAutomata[];
  languageAnalysis?: AnalisisLenguajeAutomata;
}

export default function RecorridoAutomata({ automata, title, transitions, languageAnalysis }: PropiedadesRecorridoAutomata) {
  const [activeView, setActiveView] = useState<"graph" | "formal" | "trace" | "language">("graph");
  const [isDiagramOpen, setIsDiagramOpen] = useState(false);
  const rejectionTransitions =
    automata?.transitions.filter((transition) => !transition.implicit && esEstadoRechazo(transition.to)) ?? [];
  const recorridoRechazado = transitions.some(
    (transition) => transition.status === "error" || esEstadoRechazo(transition.to)
  );

  return (
    <section className="panel">
      <header className="panel-header">
        <h2>{title}</h2>
      </header>

      {transitions.length === 0 ? (
        <p className="muted-copy">Sin transiciones para mostrar.</p>
      ) : (
        <>
          <div className="automata-view-tabs" role="tablist" aria-label="Vistas del automata">
            <button
              className={`automata-view-tab ${activeView === "graph" ? "automata-view-tab-active" : ""}`}
              type="button"
              onClick={() => setActiveView("graph")}
            >
              Diagrama
            </button>
            <button
              className={`automata-view-tab ${activeView === "formal" ? "automata-view-tab-active" : ""}`}
              type="button"
              onClick={() => setActiveView("formal")}
            >
              Vista formal
            </button>
            <button
              className={`automata-view-tab ${activeView === "trace" ? "automata-view-tab-active" : ""}`}
              type="button"
              onClick={() => setActiveView("trace")}
            >
              Recorrido
            </button>
            {languageAnalysis && (
              <button
                className={`automata-view-tab ${activeView === "language" ? "automata-view-tab-active" : ""}`}
                type="button"
                onClick={() => setActiveView("language")}
              >
                Lenguaje reconocido
              </button>
            )}
          </div>

          {activeView === "graph" && (
            <>
              {automata && (
                <div className="automata-graph-toolbar">
                  <button className="automata-open-button" type="button" onClick={() => setIsDiagramOpen(true)}>
                    Abrir automata completo
                  </button>
                </div>
              )}
              <GrafoAutomata
                title="Recorrido ejecutado"
                subtitle="Camino real que siguio esta simulacion. La vista formal muestra la definicion completa."
                transitions={transitions}
              />
            </>
          )}

          {activeView === "formal" && (
            <AutomataResultadoFormal automata={automata} title={title} transitions={transitions} />
          )}

          {activeView === "trace" && (
            <div className="automata-list automata-list-separated">
              {transitions.map((transition, index) => (
                <code className={`automata-line automata-${transition.status}`} key={`${transition.from}-${transition.to}-${index}`}>
                  {formatearTransicionAutomata(transition)}
                </code>
              ))}
            </div>
          )}

          {activeView === "language" && languageAnalysis && (
            <section className="language-analysis" aria-label={`Analisis de ${languageAnalysis.name}`}>
              <header>
                <div>
                  <p className="formal-kicker">Relacion entre codigo, cadena y AFD</p>
                  <h3>{languageAnalysis.name}</h3>
                </div>
                <span className={`language-result language-result-${languageAnalysis.result.toLowerCase()}`}>
                  {languageAnalysis.result === "ACCEPTED" ? "Aceptada" : languageAnalysis.result === "REJECTED" ? "Rechazada" : "No evaluada"}
                </span>
              </header>
              <p>{languageAnalysis.description}</p>
              <article>
                <strong>Lenguaje aceptado</strong>
                <code>{languageAnalysis.acceptedLanguage}</code>
              </article>
              <article>
                <strong>Palabra procesada en esta simulacion</strong>
                <code>{languageAnalysis.processedWord.join(" · ") || "ε"}</code>
              </article>
              <article>
                <strong>Estado alcanzado</strong>
                <code>{languageAnalysis.finalState}</code>
              </article>
              <aside>
                <strong>Responsabilidad del codigo previo al AFD</strong>
                <p>{languageAnalysis.responsibility}</p>
              </aside>
            </section>
          )}

          {isDiagramOpen && automata && (
            <div className="automata-fullscreen-backdrop" role="presentation" onClick={() => setIsDiagramOpen(false)}>
              <section
                aria-label={`Diagrama completo de ${title}`}
                aria-modal="true"
                className="automata-fullscreen-modal"
                role="dialog"
                onClick={(event) => event.stopPropagation()}
              >
                <header className="automata-fullscreen-header">
                  <div>
                    <h2>{title}</h2>
                    <p>Automata completo: se ven todos los estados y transiciones; el recorrido usado queda resaltado.</p>
                  </div>
                  <button className="popup-close" type="button" onClick={() => setIsDiagramOpen(false)}>
                    Cerrar
                  </button>
                </header>
                <div className="automata-fullscreen-body">
                  <GrafoAutomata
                    automata={automata}
                    labelMode="used"
                    layout="expanded"
                    title="Diagrama completo del automata"
                    subtitle="Las aristas grises representan transiciones que no participaron en este recorrido."
                    transitions={transitions}
                  />
                  {recorridoRechazado && rejectionTransitions.length > 0 && (
                    <section className="automata-rejection-panel" aria-label="Transiciones hacia rechazo">
                      <header>
                        <h3>Transiciones hacia rechazo</h3>
                        <p>Estas salidas son reales de delta; se activan cuando falla esa validacion.</p>
                      </header>
                      <div className="automata-rejection-grid">
                        {rejectionTransitions.map((transition, index) => (
                          <code key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}>
                            {formatearTransicionDefinicion(transition)}
                          </code>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function esEstadoRechazo(state: string) {
  return /error|rechazo/i.test(state);
}

function formatearTransicionDefinicion(transition: TransicionDefinicionAutomata) {
  return `${formatearEstadoAutomata(transition.from)} --${formatearSimboloTransicion(transition.symbol)}--> ${formatearEstadoAutomata(
    transition.to
  )}`;
}
