import { useState } from "react";
import { AutomataDefinition, AutomataDefinitionTransition, AutomataTransition } from "../types/simulation";
import { formatAutomataState, formatAutomataTransition, formatTransitionSymbol } from "../utils/displayLabels";
import AutomataResultadoFormal from "./AutomataResultadoFormal";
import GrafoAutomata from "./GrafoAutomata";

interface RecorridoAutomataProps {
  automata?: AutomataDefinition;
  title: string;
  transitions: AutomataTransition[];
}

export default function RecorridoAutomata({ automata, title, transitions }: RecorridoAutomataProps) {
  const [activeView, setActiveView] = useState<"graph" | "formal" | "table" | "trace">("graph");
  const [isDiagramOpen, setIsDiagramOpen] = useState(false);
  const rejectionTransitions =
    automata?.transitions.filter((transition) => !transition.implicit && isRejectionState(transition.to)) ?? [];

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
              className={`automata-view-tab ${activeView === "table" ? "automata-view-tab-active" : ""}`}
              type="button"
              onClick={() => setActiveView("table")}
            >
              Tabla delta
            </button>
            <button
              className={`automata-view-tab ${activeView === "trace" ? "automata-view-tab-active" : ""}`}
              type="button"
              onClick={() => setActiveView("trace")}
            >
              Recorrido
            </button>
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
                subtitle="Camino real que siguio esta simulacion. Las tablas separadas muestran la definicion formal completa."
                transitions={transitions}
              />
            </>
          )}

          {activeView === "formal" && (
            <AutomataResultadoFormal automata={automata} title={title} transitions={transitions} view="formal" />
          )}

          {activeView === "table" && (
            <AutomataResultadoFormal automata={automata} title={title} transitions={transitions} view="table" />
          )}

          {activeView === "trace" && (
            <div className="automata-list automata-list-separated">
              {transitions.map((transition, index) => (
                <code className={`automata-line automata-${transition.status}`} key={`${transition.from}-${transition.to}-${index}`}>
                  {formatAutomataTransition(transition)}
                </code>
              ))}
            </div>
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
                    subtitle="Las aristas grises existen en delta pero no participaron en este recorrido. Sus etiquetas completas estan en la tabla delta."
                    transitions={transitions}
                  />
                  {rejectionTransitions.length > 0 && (
                    <section className="automata-rejection-panel" aria-label="Transiciones hacia rechazo">
                      <header>
                        <h3>Transiciones hacia rechazo</h3>
                        <p>Estas salidas son reales de delta; se activan cuando falla esa validacion.</p>
                      </header>
                      <div className="automata-rejection-grid">
                        {rejectionTransitions.map((transition, index) => (
                          <code key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}>
                            {formatDefinitionTransition(transition)}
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

function isRejectionState(state: string) {
  return /error|rechazo/i.test(state);
}

function formatDefinitionTransition(transition: AutomataDefinitionTransition) {
  return `${formatAutomataState(transition.from)} --${formatTransitionSymbol(transition.symbol)}--> ${formatAutomataState(
    transition.to
  )}`;
}
