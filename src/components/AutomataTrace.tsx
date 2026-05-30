import { AutomataTransition } from "../types/simulation";

interface AutomataTraceProps {
  title: string;
  transitions: AutomataTransition[];
}

export default function AutomataTrace({ title, transitions }: AutomataTraceProps) {
  return (
    <section className="panel">
      <header className="panel-header">
        <h2>{title}</h2>
      </header>

      {transitions.length === 0 ? (
        <p className="muted-copy">Sin transiciones para mostrar.</p>
      ) : (
        <div className="automata-list">
          {transitions.map((transition, index) => (
            <code className={`automata-line automata-${transition.status}`} key={`${transition.from}-${transition.to}-${index}`}>
              {transition.from} --{transition.symbol}--&gt; {transition.to}
            </code>
          ))}
        </div>
      )}
    </section>
  );
}
