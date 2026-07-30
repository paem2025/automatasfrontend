import { PasoSimulacion } from "../tipos/simulacion";

interface PropiedadesLineaTiempoPasos {
  steps: PasoSimulacion[];
}

export default function LineaTiempoPasos({ steps }: PropiedadesLineaTiempoPasos) {
  return (
    <section className="panel">
      <header className="panel-header">
        <h2>Pasos explicados</h2>
      </header>

      {steps.length === 0 ? (
        <p className="muted-copy">Todavia no hay pasos para mostrar.</p>
      ) : (
        <ol className="timeline">
          {steps.map((step, index) => (
            <li className={`timeline-item timeline-${step.status}`} key={`${step.description}-${index}`}>
              {step.description}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
