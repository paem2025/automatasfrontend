import { SimulationResponse } from "../types/simulation";

interface SimulationResultProps {
  result: SimulationResponse | null;
  apiError: string | null;
  isLoading: boolean;
}

export default function SimulationResult({ result, apiError, isLoading }: SimulationResultProps) {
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
          <p className="result-note">Verifica que el backend este activo en /api/simulate.</p>
        </div>
      )}

      {!isLoading && !apiError && !result && (
        <p className="muted-copy">
          Carga los datos y presiona <strong>Simular paquete</strong> para ver el resultado.
        </p>
      )}

      {!isLoading && !apiError && result && (
        <div className={`result-box ${result.delivered ? "result-ok" : "result-error"}`}>
          <p className="result-title">
            Resultado: <strong>{result.resultLabel}</strong>
          </p>
          <p>
            Camino: <strong>{result.reachedPath.join(" -> ")}</strong>
            {!result.delivered && " -> X"}
          </p>
          <p>
            Protocolo detectado: <strong>{result.detectedProtocol}</strong>
          </p>
          <p>Motivo: {result.reason}</p>
        </div>
      )}
    </section>
  );
}
