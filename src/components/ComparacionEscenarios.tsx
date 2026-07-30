import {
  demoFailureScenario,
  demoProtocolFailureScenario,
  demoSuccessScenario
} from "../data/configuracionPredeterminada";

export default function ComparacionEscenarios() {
  return (
    <section className="panel scenario-comparison-panel">
      <header className="panel-header">
        <h2>Comparacion de casos</h2>
        <p>
          La topologia es la misma. Lo que cambia es la configuracion que provoca la
          aceptacion o el rechazo.
        </p>
      </header>

      <div className="scenario-comparison-table-wrap">
        <table className="scenario-comparison-table">
          <thead>
            <tr>
              <th>Dato o resultado</th>
              <th className="comparison-success">Caso correcto</th>
              <th className="comparison-network-error">Error de red</th>
              <th className="comparison-protocol-error">Error de protocolo</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>Gateway de PC2</th>
              <td>{demoSuccessScenario.pc2.gateway}</td>
              <td className="comparison-changed">{demoFailureScenario.pc2.gateway}</td>
              <td>{demoProtocolFailureScenario.pc2.gateway}</td>
            </tr>
            <tr>
              <th>Router eth1</th>
              <td>{demoSuccessScenario.router.eth1.ip}</td>
              <td>{demoFailureScenario.router.eth1.ip}</td>
              <td>{demoProtocolFailureScenario.router.eth1.ip}</td>
            </tr>
            <tr>
              <th>Servicio en PC2</th>
              <td>Disponible</td>
              <td>Disponible</td>
              <td className="comparison-changed">Puerto TCP cerrado</td>
            </tr>
            <tr>
              <th>Comparacion clave</th>
              <td>Gateway PC2 = Router eth1</td>
              <td className="comparison-changed">Gateway PC2 != Router eth1</td>
              <td>La red coincide; el servicio no escucha</td>
            </tr>
            <tr>
              <th>Automata de red</th>
              <td><StatusBadge tone="ok">Aceptado: qFinal</StatusBadge></td>
              <td><StatusBadge tone="error">Rechazado: qError</StatusBadge></td>
              <td><StatusBadge tone="ok">Aceptado: qFinal</StatusBadge></td>
            </tr>
            <tr>
              <th>Automata de protocolo</th>
              <td><StatusBadge tone="ok">Aceptado: pTcpClosed</StatusBadge></td>
              <td><StatusBadge tone="muted">No se completa por la red</StatusBadge></td>
              <td><StatusBadge tone="error">Rechazado: pTcpError</StatusBadge></td>
            </tr>
            <tr>
              <th>Transicion decisiva</th>
              <td><code>DESTINO_ALCANZADO</code></td>
              <td><code>RUTA_DESTINO_INVALIDA</code></td>
              <td><code>TCP_RST</code></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="scenario-defense-grid">
        <article className="scenario-defense-card defense-success">
          <p>Como explicarlo</p>
          <h3>Caso correcto</h3>
          <span>
            PC2 usa como gateway la interfaz eth1 del router. La ruta es coherente, PC2
            recibe el paquete y TCP completa su recorrido.
          </span>
        </article>

        <article className="scenario-defense-card defense-network-error">
          <p>Diferencia exacta</p>
          <h3>Error de red</h3>
          <span>
            Solo cambia el gateway de PC2: queda en 10.0.0.254, pero Router1 eth1 es
            10.0.0.1. La red rechaza antes de completar el protocolo.
          </span>
        </article>

        <article className="scenario-defense-card defense-protocol-error">
          <p>Diferencia exacta</p>
          <h3>Error de protocolo</h3>
          <span>
            Las IP, mascaras y gateways siguen correctos. PC2 es alcanzado, pero responde
            TCP RST porque el puerto esta cerrado.
          </span>
        </article>
      </div>

      <aside className="scenario-defense-summary">
        <strong>Respuesta corta para el profesor:</strong>
        <span>
          En el error de red cambia el gateway de PC2 y el AF de red termina en qError.
          En el error de protocolo la red llega a qFinal, pero TCP recibe RST y termina en
          pTcpError.
        </span>
      </aside>
    </section>
  );
}

interface StatusBadgeProps {
  tone: "ok" | "error" | "muted";
  children: string;
}

function StatusBadge({ tone, children }: StatusBadgeProps) {
  return <span className={`comparison-status comparison-status-${tone}`}>{children}</span>;
}
