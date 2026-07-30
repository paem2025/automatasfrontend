import { AutomataDefinition, AutomataTransition } from "../types/simulation";
import { inferObservedAcceptingStates } from "../utils/automataAcceptance";
import { formatAutomataState } from "../utils/displayLabels";

interface AutomataResultadoFormalProps {
  automata?: AutomataDefinition;
  title: string;
  transitions: AutomataTransition[];
}

export default function AutomataResultadoFormal({ automata, title, transitions }: AutomataResultadoFormalProps) {
  const model = automata ? buildCompleteModel(automata, transitions) : buildObservedModel(transitions);

  if (transitions.length === 0) {
    return null;
  }

  return (
    <section className="formal-result-card" aria-label={`Resumen formal de ${title}`}>
      <header className="formal-result-header">
        <div>
          <p className="formal-kicker">Resultado formal</p>
          <h3>{title}</h3>
        </div>
        <span className={`formal-result-chip ${model.accepted ? "formal-chip-ok" : "formal-chip-error"}`}>
          {model.accepted ? "Aceptado" : "Rechazado"}
        </span>
      </header>

      <div className="formal-result-layout formal-result-layout-summary">
        <article className="formal-section formal-definition">
          <p className="formal-section-title">{model.isComplete ? "AFD completo" : "AFD observado"}</p>
          <div className="formal-tuple-heading">
            <code>AFD = (E, Σ, δ, e₀, F)</code>
            <span>5-tupla utilizada en la Unidad 2</span>
          </div>

          <div className={`formal-determinism-check ${model.deterministic ? "formal-deterministic-ok" : "formal-deterministic-error"}`}>
            <strong>{model.deterministic ? "Determinista" : "No determinista"}</strong>
            <span>
              {model.deterministic
                ? "Para cada estado y simbolo existe como maximo una transicion posible."
                : "Existe al menos un estado y simbolo con mas de una transicion posible."}
            </span>
          </div>

          <dl className="formal-tuple-grid">
            <div className="formal-tuple-item">
              <dt>
                <code>E</code>
                <span>Conjunto de estados</span>
              </dt>
              <dd>
                <code>{formatSet(model.states)}</code>
              </dd>
            </div>

            <div className="formal-tuple-item">
              <dt>
                <code>Σ</code>
                <span>Alfabeto de entrada</span>
              </dt>
              <dd>
                <code>{formatSet(model.alphabet)}</code>
              </dd>
            </div>

            <div className="formal-tuple-item">
              <dt>
                <code>δ</code>
                <span>Funcion de transicion</span>
              </dt>
              <dd>
                <code>δ: E × Σ → E</code>
                <span>
                  La tabla inferior muestra <strong>{model.deltaLines.length}</strong>{" "}
                  transiciones explicitas.
                </span>
              </dd>
            </div>

            <div className="formal-tuple-item">
              <dt>
                <code>e₀</code>
                <span>Estado inicial</span>
              </dt>
              <dd>
                <code>{model.startState}</code>
                <small>{formatAutomataState(model.startState)}</small>
              </dd>
            </div>

            <div className="formal-tuple-item formal-tuple-final">
              <dt>
                <code>F</code>
                <span>Estados de aceptacion</span>
              </dt>
              <dd>
                <code>{formatSet(model.finalStates)}</code>
                <small>Unicamente estos estados producen aceptacion.</small>
              </dd>
            </div>
          </dl>

          <p>
            El recorrido parte desde{" "}
            <strong>{formatStateReference(model.startState)}</strong> y termina en{" "}
            <strong>{formatStateReference(model.lastState)}</strong>.
          </p>
          {automata?.sinkState && (
            <div className="formal-default-rule">
              <p>
                La funcion es total. Toda combinacion que no aparece en la lista
                explicita conduce al estado de rechazo permanente.
              </p>
              <code>δ(e, a) = {automata.sinkState}, si no existe una transicion explicita</code>
              <code>δ({automata.sinkState}, a) = {automata.sinkState}, para todo a ∈ Σ</code>
            </div>
          )}
        </article>

        <article className="formal-section formal-delta-card">
          <p className="formal-section-title">
            {model.isComplete ? "Transiciones explicitas de δ" : "Funcion delta del recorrido"}
          </p>
          <div className="formal-delta-grid">
            {model.deltaLines.map((transition, index) => (
              <code
                className={`formal-delta-line formal-delta-${transition.status ?? "neutral"}`}
                key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}
              >
                δ({transition.from}, {transition.symbol}) = {transition.to}
              </code>
            ))}
          </div>
        </article>

        <article className="formal-section formal-explanation-card">
          <p className="formal-section-title">Lectura del resultado</p>
          <p>
            La secuencia de simbolos procesada es{" "}
            <code className="formal-input-sequence">
              {transitions.map((transition) => transition.symbol).join(" → ")}
            </code>.{" "}
            {model.accepted
              ? "Todas las transiciones del recorrido fueron validas y el estado alcanzado pertenece al conjunto de finales."
              : "El recorrido contiene una transicion de rechazo o termina fuera del conjunto formal de estados finales."}
          </p>
        </article>
      </div>
    </section>
  );
}

function buildObservedModel(transitions: AutomataTransition[]) {
  const states: string[] = [];
  const alphabet: string[] = [];

  transitions.forEach((transition) => {
    appendUnique(states, transition.from);
    appendUnique(states, transition.to);
    appendUnique(alphabet, transition.symbol);
  });

  const lastTransition = transitions[transitions.length - 1];
  const accepted = transitions.length > 0 && transitions.every((transition) => transition.status !== "error");

  return {
    accepted,
    alphabet,
    deltaLines: transitions,
    deterministic: isDeterministic(transitions),
    finalStates: inferObservedAcceptingStates(transitions),
    isComplete: false,
    lastState: lastTransition?.to ?? states[states.length - 1] ?? "-",
    startState: transitions[0]?.from ?? states[0] ?? "-",
    states
  };
}

function buildCompleteModel(automata: AutomataDefinition, trace: AutomataTransition[]) {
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
    deterministic: isDeterministic(automata.transitions),
    isComplete: true,
    lastState,
    startState: automata.initialState,
    states: automata.states
  };
}

function appendUnique(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function formatSet(values: string[]): string {
  return `{${values.join(", ")}}`;
}

function formatStateReference(state: string): string {
  const label = formatAutomataState(state);
  return label === state ? state : `${state} (${label})`;
}

function isDeterministic(transitions: Array<{ from: string; symbol: string; to: string }>): boolean {
  const destinations = new Map<string, string>();

  for (const transition of transitions) {
    const key = `${transition.from}::${transition.symbol}`;
    const currentDestination = destinations.get(key);
    if (currentDestination !== undefined && currentDestination !== transition.to) {
      return false;
    }
    destinations.set(key, transition.to);
  }

  return true;
}
