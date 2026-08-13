import { DefinicionAutomata, TransicionAutomata } from "../tipos/simulacion";
import { inferirEstadosAceptacionObservados } from "../utilidades/aceptacionAutomata";
import { formatearEstadoAutomata, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";

interface PropiedadesResultadoFormalAutomata {
  automata?: DefinicionAutomata;
  title: string;
  transitions: TransicionAutomata[];
}

export default function AutomataResultadoFormal({ automata, title, transitions }: PropiedadesResultadoFormalAutomata) {
  const model = automata ? construirModeloCompleto(automata, transitions) : construirModeloObservado(transitions);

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
            <span>Definicion formal del automata determinista</span>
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
                <code>{formatearConjunto(model.states, formatearEstadoAutomata)}</code>
              </dd>
            </div>

            <div className="formal-tuple-item">
              <dt>
                <code>Σ</code>
                <span>Alfabeto de entrada</span>
              </dt>
              <dd>
                <code>{formatearConjunto(model.alphabet, formatearSimboloTransicion)}</code>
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
                <code>{formatearEstadoAutomata(model.startState)}</code>
                <small>Codigo interno: {model.startState}</small>
              </dd>
            </div>

            <div className="formal-tuple-item formal-tuple-final">
              <dt>
                <code>F</code>
                <span>Estados de aceptacion</span>
              </dt>
              <dd>
                <code>{formatearConjunto(model.finalStates, formatearEstadoAutomata)}</code>
                <small>Unicamente estos estados producen aceptacion.</small>
              </dd>
            </div>
          </dl>

          <p>
            El recorrido parte desde{" "}
            <strong>{formatearReferenciaEstado(model.startState)}</strong> y termina en{" "}
            <strong>{formatearReferenciaEstado(model.lastState)}</strong>.
          </p>
          {automata?.sinkState && (
            <div className="formal-default-rule">
              <p>
                La funcion es total. Toda combinacion que no aparece en la lista
                explicita conduce al estado de rechazo permanente.
              </p>
              <code>Cualquier caso no listado → {formatearEstadoAutomata(automata.sinkState)}</code>
              <code>
                Desde {formatearEstadoAutomata(automata.sinkState)}, el automata permanece en rechazo.
              </code>
            </div>
          )}
        </article>

        <article className="formal-section formal-delta-card">
          <p className="formal-section-title">
            {model.isComplete ? "Transiciones del automata (δ)" : "Transiciones del recorrido"}
          </p>
          <div className="formal-delta-grid">
            {model.deltaLines.map((transition, index) => (
              <code
                className={`formal-delta-line formal-delta-${transition.status ?? "neutral"}`}
                key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}
              >
                {formatearEstadoAutomata(transition.from)} —{formatearSimboloTransicion(transition.symbol)}→{" "}
                {formatearEstadoAutomata(transition.to)}
              </code>
            ))}
          </div>
        </article>

        <article className="formal-section formal-explanation-card">
          <p className="formal-section-title">Lectura del resultado</p>
          <p>
            La secuencia de simbolos procesada es{" "}
            <code className="formal-input-sequence">
              {transitions.map((transition) => formatearSimboloTransicion(transition.symbol)).join(" → ")}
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

function construirModeloObservado(transitions: TransicionAutomata[]) {
  const states: string[] = [];
  const alphabet: string[] = [];

  transitions.forEach((transition) => {
    agregarUnico(states, transition.from);
    agregarUnico(states, transition.to);
    agregarUnico(alphabet, transition.symbol);
  });

  const lastTransition = transitions[transitions.length - 1];
  const accepted = transitions.length > 0 && transitions.every((transition) => transition.status !== "error");

  return {
    accepted,
    alphabet,
    deltaLines: transitions,
    deterministic: esDeterminista(transitions),
    finalStates: inferirEstadosAceptacionObservados(transitions),
    isComplete: false,
    lastState: lastTransition?.to ?? states[states.length - 1] ?? "-",
    startState: transitions[0]?.from ?? states[0] ?? "-",
    states
  };
}

function construirModeloCompleto(automata: DefinicionAutomata, trace: TransicionAutomata[]) {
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
    deterministic: esDeterminista(automata.transitions),
    isComplete: true,
    lastState,
    startState: automata.initialState,
    states: automata.states
  };
}

function agregarUnico(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function formatearConjunto(values: string[], formatter: (value: string) => string = (value) => value): string {
  return `{${values.map(formatter).join(", ")}}`;
}

function formatearReferenciaEstado(state: string): string {
  const label = formatearEstadoAutomata(state);
  return label === state ? state : `${state} (${label})`;
}

function esDeterminista(transitions: Array<{ from: string; symbol: string; to: string }>): boolean {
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
