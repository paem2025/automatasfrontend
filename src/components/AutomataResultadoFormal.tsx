import { AutomataDefinition, AutomataTransition } from "../types/simulation";
import { formatAutomataState, formatTransitionSymbol } from "../utils/displayLabels";

interface AutomataResultadoFormalProps {
  automata?: AutomataDefinition;
  title: string;
  transitions: AutomataTransition[];
  view?: "formal" | "table";
}

export default function AutomataResultadoFormal({ automata, title, transitions, view = "formal" }: AutomataResultadoFormalProps) {
  const model = automata ? buildCompleteModel(automata, transitions) : buildObservedModel(transitions);

  if (transitions.length === 0) {
    return null;
  }

  return (
    <section className="formal-result-card" aria-label={`Resumen formal de ${title}`}>
      <header className="formal-result-header">
        <div>
          <p className="formal-kicker">{view === "table" ? "Tabla delta" : "Resultado formal"}</p>
          <h3>{view === "table" ? "Tabla de transicion" : title}</h3>
        </div>
        <span className={`formal-result-chip ${model.accepted ? "formal-chip-ok" : "formal-chip-error"}`}>
          {model.accepted ? "Aceptado" : "Rechazado"}
        </span>
      </header>

      {view === "table" ? (
        <article className="formal-section formal-table-card">
          <p className="formal-section-title">
            {model.isComplete ? "Tabla de transicion completa" : "Tabla de transicion observada"}
          </p>
          <div className="formal-table-wrap">
            <table className="formal-transition-table">
              <thead>
                <tr>
                  <th>delta</th>
                  {model.alphabet.map((symbol) => (
                    <th key={symbol}>{formatTransitionSymbol(symbol)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {model.states.map((state) => (
                  <tr key={state}>
                    <th>{formatAutomataState(state)}</th>
                    {model.alphabet.map((symbol) => (
                      <td key={`${state}-${symbol}`}>{formatTargets(model.table.get(`${state}::${symbol}`) ?? [])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        <div className="formal-result-layout formal-result-layout-summary">
          <article className="formal-section formal-definition">
            <p className="formal-section-title">{model.isComplete ? "AF completo" : "AF observado"}</p>
            <code>
              AF = &lt;{formatSet(model.states, formatAutomataState)}, {formatSet(model.alphabet, formatTransitionSymbol)}, delta,{" "}
              {formatAutomataState(model.startState)}, {formatSet(model.finalStates, formatAutomataState)}&gt;
            </code>
            <p>
              El recorrido parte desde <strong>{formatAutomataState(model.startState)}</strong> y termina en{" "}
              <strong>{formatAutomataState(model.lastState)}</strong>.
            </p>
            {automata?.sinkState && (
              <p>
                La funcion delta es total: toda combinacion no dibujada explicitamente conduce al estado de rechazo permanente{" "}
                <strong>{formatAutomataState(automata.sinkState)}</strong>.
              </p>
            )}
          </article>

          <article className="formal-section formal-delta-card">
            <p className="formal-section-title">{model.isComplete ? "Funcion delta del AF" : "Funcion delta del recorrido"}</p>
            <div className="formal-delta-grid">
              {model.deltaLines.map((transition, index) => (
                <code
                  className={`formal-delta-line formal-delta-${transition.status ?? "neutral"}`}
                  key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}
                >
                  delta({formatAutomataState(transition.from)}, {formatTransitionSymbol(transition.symbol)}) ={" "}
                  {formatAutomataState(transition.to)}
                </code>
              ))}
            </div>
          </article>

          <article className="formal-section formal-explanation-card">
            <p className="formal-section-title">Lectura del resultado</p>
            <p>
              La secuencia de simbolos procesada es{" "}
              <strong>{transitions.map((transition) => formatTransitionSymbol(transition.symbol)).join(" -> ")}</strong>.{" "}
              {model.accepted
                ? "Todas las transiciones del recorrido fueron validas y el estado alcanzado pertenece al conjunto de finales."
                : "El recorrido contiene una transicion de rechazo o termina fuera del conjunto formal de estados finales."}
            </p>
          </article>
        </div>
      )}
    </section>
  );
}

function buildObservedModel(transitions: AutomataTransition[]) {
  const states: string[] = [];
  const alphabet: string[] = [];
  const table = new Map<string, string[]>();

  transitions.forEach((transition) => {
    appendUnique(states, transition.from);
    appendUnique(states, transition.to);
    appendUnique(alphabet, transition.symbol);

    const key = `${transition.from}::${transition.symbol}`;
    const targets = table.get(key) ?? [];
    appendUnique(targets, transition.to);
    table.set(key, targets);
  });

  const lastTransition = transitions[transitions.length - 1];
  const accepted = transitions.length > 0 && transitions.every((transition) => transition.status !== "error");

  return {
    accepted,
    alphabet,
    deltaLines: transitions,
    finalStates: lastTransition ? [lastTransition.to] : [],
    isComplete: false,
    lastState: lastTransition?.to ?? states[states.length - 1] ?? "-",
    startState: transitions[0]?.from ?? states[0] ?? "-",
    states,
    table
  };
}

function buildCompleteModel(automata: AutomataDefinition, trace: AutomataTransition[]) {
  const table = new Map<string, string[]>();
  automata.transitions.forEach((transition) => {
    const key = `${transition.from}::${transition.symbol}`;
    const targets = table.get(key) ?? [];
    appendUnique(targets, transition.to);
    table.set(key, targets);
  });

  const lastTrace = trace[trace.length - 1];
  const lastState = lastTrace?.to ?? automata.initialState;
  const accepted = trace.length > 0 && trace.every((transition) => transition.status !== "error") && automata.finalStates.includes(lastState);

  return {
    accepted,
    alphabet: automata.alphabet,
    deltaLines: automata.transitions.filter((transition) => !transition.implicit).map((transition) => {
      const traceTransition = trace.find((item) => item.from === transition.from && item.symbol === transition.symbol && item.to === transition.to);
      return {
        ...transition,
        status: traceTransition?.status ?? "neutral"
      };
    }),
    finalStates: automata.finalStates,
    isComplete: true,
    lastState,
    startState: automata.initialState,
    states: automata.states,
    table
  };
}

function appendUnique(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function formatSet(values: string[], formatter: (value: string) => string): string {
  return `{${values.map(formatter).join(", ")}}`;
}

function formatTargets(targets: string[]): string {
  if (targets.length === 0) {
    return "-";
  }

  return targets.map(formatAutomataState).join(", ");
}
