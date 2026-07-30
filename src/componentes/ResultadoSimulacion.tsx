import { RespuestaSimulacion } from "../tipos/simulacion";
import { formatearRecorridoRed, formatearNombreProtocolo, formatearResultadoProtocolo } from "../utilidades/etiquetasVisuales";

interface PropiedadesResultadoSimulacion {
  result: RespuestaSimulacion | null;
  apiError: string | null;
  isLoading: boolean;
  onOpenErrorDetails: () => void;
  onOpenNetworkAutomata: () => void;
  onOpenProtocolAutomata: () => void;
}

export default function ResultadoSimulacion({
  result,
  apiError,
  isLoading,
  onOpenErrorDetails,
  onOpenNetworkAutomata,
  onOpenProtocolAutomata
}: PropiedadesResultadoSimulacion) {
  const simulationAccepted = Boolean(result?.networkAccepted && result?.protocolAccepted);
  const requestReachedPc2 = result?.reachedPath.at(-1) === "PC2";

  return (
    <section className="panel">
      <header className="panel-header">
        <h2>Resultado de simulacion</h2>
      </header>

      {isLoading && <p className="status-chip status-info">Simulando paquete...</p>}

      {!isLoading && apiError && (
        <div className="result-box result-error">
          <p className="result-title">No se pudo completar la simulacion</p>
          <p>{apiError}</p>
          <p className="result-note">Verifica que el servicio de simulacion este activo en /api/simulate.</p>
          <button className="hub-button hub-primary result-inline-button" type="button" onClick={onOpenErrorDetails}>
            Explicar error
          </button>
        </div>
      )}

      {!isLoading && !apiError && !result && (
        <p className="muted-copy">
          Carga los datos y presiona <strong>Simular paquete</strong> para ver el resultado.
        </p>
      )}

      {!isLoading && !apiError && result && (
        <div className="result-content">
          <div className={`result-box ${simulationAccepted ? "result-ok" : "result-error"}`}>
            <p className="result-title">
              Resultado: <strong>{result.resultLabel}</strong>
            </p>
            <p>
              Recorrido: <strong>{formatearRecorridoRed(result.reachedPath)}</strong>
              {!result.networkAccepted && !requestReachedPc2 && " -> X"}
            </p>
            {!result.networkAccepted && requestReachedPc2 && (
              <p>
                Retorno: <strong>PC2 -&gt; X</strong> · la respuesta no pudo volver a PC1.
              </p>
            )}
            <p>
              Servicio inferido por puerto: <strong>{formatearNombreProtocolo(result.detectedProtocol)}</strong>
            </p>
            <p>
              Automata de red: <strong>{result.networkAccepted ? "Aceptado" : "Rechazado"}</strong>
              {" · "}
              Automata de protocolo:{" "}
              <strong>{formatearResultadoProtocolo(result.networkAccepted, result.protocolAccepted)}</strong>
            </p>
            {!result.protocolAccepted && (
              <p className="result-note">
                El servicio se identifica por el puerto configurado, pero su intercambio no llegó a completarse.
              </p>
            )}
            <p>Motivo: {result.reason}</p>
          </div>

          <div className="result-action-grid">
            {!simulationAccepted && (
              <article className="result-action-card result-action-error">
                <div>
                  <p className="result-action-kicker">Diagnostico</p>
                  <h3>Por que fallo</h3>
                  <p>Abre una explicacion paso a paso con el punto exacto de rechazo y valores a revisar.</p>
                </div>
                <button className="hub-button hub-primary" type="button" onClick={onOpenErrorDetails}>
                  Explicar error
                </button>
              </article>
            )}

            <article className="result-action-card">
              <div>
                <p className="result-action-kicker">AF de red</p>
                <h3>Estados de enrutamiento</h3>
                <p>Visualiza validaciones, puerta de enlace, ruta y estado final en un popup amplio.</p>
              </div>
              <button className="hub-button hub-primary" type="button" onClick={onOpenNetworkAutomata}>
                Ver automata de red
              </button>
            </article>

            <article className="result-action-card">
              <div>
                <p className="result-action-kicker">AF de protocolo</p>
                <h3>Estados de transporte</h3>
                <p>Visualiza ARP, TCP/UDP, puerto detectado y aceptacion o rechazo.</p>
              </div>
              <button className="hub-button hub-primary" type="button" onClick={onOpenProtocolAutomata}>
                Ver automata de protocolo
              </button>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
