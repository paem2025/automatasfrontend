import {
  demoFailureScenario,
  demoProtocolFailureScenario,
  demoSuccessScenario
} from "../data/configuracionPredeterminada";

export default function ComparacionEscenarios() {
  return (
    <section className="panel scenario-comparison-panel">
      <div className="simple-comparison-intro">
        <strong>La idea importante</strong>
        <p>
          Hay dos formas distintas de fallar: puede estar mal el camino de red o puede
          estar bien la red y fallar solamente la conexion TCP.
        </p>
      </div>

      <div className="simple-scenario-grid">
        <ScenarioCard
          tone="success"
          number="1"
          title="Caso correcto"
          changeLabel="No hay datos incorrectos"
          changeValue="Gateway y puerto correctos"
          steps={[
            {
              label: "Gateway de PC2",
              value: `${demoSuccessScenario.pc2.gateway} = Router ${demoSuccessScenario.router.eth1.ip}`,
              status: "ok"
            },
            { label: "Red", value: "El paquete llega a PC2", status: "ok" },
            { label: "TCP", value: "El puerto responde", status: "ok" }
          ]}
          result="Todo funciona"
        />

        <ScenarioCard
          tone="network"
          number="2"
          title="Error de red"
          changeLabel="Lo unico que cambia"
          changeValue={`Gateway PC2: ${demoFailureScenario.pc2.gateway}`}
          steps={[
            {
              label: "Gateway de PC2",
              value: `${demoFailureScenario.pc2.gateway} ≠ Router ${demoFailureScenario.router.eth1.ip}`,
              status: "error"
            },
            { label: "Red", value: "La configuracion no coincide", status: "error" },
            { label: "TCP", value: "No puede completarse", status: "stopped" }
          ]}
          result="Falla la red"
        />

        <ScenarioCard
          tone="protocol"
          number="3"
          title="Error de protocolo"
          changeLabel="Lo unico que cambia"
          changeValue="El puerto TCP esta cerrado"
          steps={[
            {
              label: "Gateway de PC2",
              value: `${demoProtocolFailureScenario.pc2.gateway} = Router ${demoProtocolFailureScenario.router.eth1.ip}`,
              status: "ok"
            },
            { label: "Red", value: "El paquete llega a PC2", status: "ok" },
            { label: "TCP", value: "PC2 rechaza el puerto", status: "error" }
          ]}
          result="La red funciona, TCP falla"
        />
      </div>

      <div className="simple-comparison-answer">
        <span className="simple-answer-icon">!</span>
        <div>
          <strong>Si el profesor pregunta “¿en qué cambia?”</strong>
          <p>
            En el <b>error de red</b>, el gateway de PC2 es incorrecto. En el{" "}
            <b>error de protocolo</b>, toda la red está bien, pero el puerto TCP está
            cerrado.
          </p>
        </div>
      </div>

      <details className="technical-comparison-details">
        <summary>Ver nombres técnicos de los estados</summary>
        <div className="technical-comparison-grid">
          <p>
            <strong>Correcto:</strong> red en <code>qFinal</code> y TCP en{" "}
            <code>pTcpClosed</code>.
          </p>
          <p>
            <strong>Error de red:</strong> transición{" "}
            <code>RUTA_DESTINO_INVALIDA</code> y estado <code>qError</code>.
          </p>
          <p>
            <strong>Error de protocolo:</strong> red en <code>qFinal</code>, respuesta{" "}
            <code>TCP_RST</code> y estado <code>pTcpError</code>.
          </p>
        </div>
      </details>
    </section>
  );
}

type ScenarioTone = "success" | "network" | "protocol";
type StepStatus = "ok" | "error" | "stopped";

interface ScenarioStep {
  label: string;
  value: string;
  status: StepStatus;
}

interface ScenarioCardProps {
  tone: ScenarioTone;
  number: string;
  title: string;
  changeLabel: string;
  changeValue: string;
  steps: ScenarioStep[];
  result: string;
}

function ScenarioCard({
  tone,
  number,
  title,
  changeLabel,
  changeValue,
  steps,
  result
}: ScenarioCardProps) {
  return (
    <article className={`simple-scenario-card simple-scenario-${tone}`}>
      <header>
        <span className="simple-scenario-number">{number}</span>
        <h3>{title}</h3>
      </header>

      <div className="simple-scenario-change">
        <span>{changeLabel}</span>
        <strong>{changeValue}</strong>
      </div>

      <div className="simple-scenario-flow">
        {steps.map((step, index) => (
          <div className="simple-flow-unit" key={`${step.label}-${step.value}`}>
            <div className={`simple-flow-step simple-flow-${step.status}`}>
              <span className="simple-flow-symbol" aria-hidden="true">
                {step.status === "ok" ? "✓" : step.status === "error" ? "×" : "—"}
              </span>
              <div>
                <small>{step.label}</small>
                <strong>{step.value}</strong>
              </div>
            </div>
            {index < steps.length - 1 && <span className="simple-flow-arrow">↓</span>}
          </div>
        ))}
      </div>

      <p className="simple-scenario-result">{result}</p>
    </article>
  );
}
