import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  canonicalPath,
  defaultPacketConfig,
  defaultPc1Config,
  defaultPc2Config,
  defaultRouterConfig,
  demoFailureScenario,
  demoSuccessScenario
} from "../data/defaultConfig";
import { buildPlaybackFrames } from "../data/playbackFrames";
import { simulatePacket } from "../services/simulationApi";
import { ValidationFieldErrors } from "../types/formValidation";
import { PacketConfig, PcConfig, RouterConfig, SimulationRequest, SimulationResponse } from "../types/simulation";
import { validateSimulationInput } from "../utils/validateSimulationInput";
import AutomataTrace from "./AutomataTrace";
import NetworkDiagram from "./NetworkDiagram";
import PacketForm from "./PacketForm";
import PcConfigForm from "./PcConfigForm";
import PopupModal from "./PopupModal";
import RouterConfigForm from "./RouterConfigForm";
import SimulationResult from "./SimulationResult";
import StepsTimeline from "./StepsTimeline";
import TransitionPlayback from "./TransitionPlayback";

const useMockMode = import.meta.env.VITE_USE_MOCK === "true";
const CONFIG_STORAGE_KEY = "routesim_automata_config_v1";

type ModalView = "config" | "playback" | "result" | "steps" | "automata" | null;

interface StoredConfiguration {
  pc1: PcConfig;
  pc2: PcConfig;
  router: RouterConfig;
  packet: PacketConfig;
}

export default function SimulatorPage() {
  const [pc1, setPc1] = useState<PcConfig>(defaultPc1Config);
  const [pc2, setPc2] = useState<PcConfig>(defaultPc2Config);
  const [router, setRouter] = useState<RouterConfig>(defaultRouterConfig);
  const [packet, setPacket] = useState<PacketConfig>(defaultPacketConfig);

  const [result, setResult] = useState<SimulationResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalView>(null);
  const [playbackIndex, setPlaybackIndex] = useState(0);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationFieldErrors>({});
  const [validationSummary, setValidationSummary] = useState<string[]>([]);

  const requestPayload = useMemo<SimulationRequest>(
    () => ({
      pc1,
      pc2,
      router,
      packet
    }),
    [packet, pc1, pc2, router]
  );

  const playbackFrames = useMemo(() => {
    if (!result) {
      return [];
    }
    return buildPlaybackFrames(result);
  }, [result]);

  const activeFrame = playbackFrames[playbackIndex] ?? null;
  const playbackComplete = playbackFrames.length > 0 && playbackIndex >= playbackFrames.length - 1 && !isPlaybackPlaying;

  const animatedReachedPath = useMemo(() => {
    if (!result) {
      return [];
    }

    if (!activeFrame) {
      return result.reachedPath;
    }

    const limit = Math.min(result.reachedPath.length, activeFrame.packetNodeIndex + 1);
    return result.reachedPath.slice(0, Math.max(1, limit));
  }, [activeFrame, result]);

  const activeLinkIndex = useMemo(() => {
    if (!activeFrame || playbackIndex === 0) {
      return null;
    }

    const previousFrame = playbackFrames[playbackIndex - 1];
    if (!previousFrame) {
      return null;
    }

    if (activeFrame.packetNodeIndex > previousFrame.packetNodeIndex) {
      return activeFrame.packetNodeIndex - 1;
    }

    return null;
  }, [activeFrame, playbackFrames, playbackIndex]);

  useEffect(() => {
    const storedConfig = readStoredConfiguration();
    if (!storedConfig) {
      return;
    }

    setPc1(storedConfig.pc1);
    setPc2(storedConfig.pc2);
    setRouter(storedConfig.router);
    setPacket(storedConfig.packet);
  }, []);

  useEffect(() => {
    persistConfiguration({
      pc1,
      pc2,
      router,
      packet
    });
  }, [packet, pc1, pc2, router]);

  useEffect(() => {
    if (!result) {
      setPlaybackIndex(0);
      setIsPlaybackPlaying(false);
      return;
    }

    setPlaybackIndex(0);
    setIsPlaybackPlaying(true);
  }, [result]);

  useEffect(() => {
    if (!isPlaybackPlaying || playbackFrames.length === 0) {
      return;
    }

    if (playbackIndex >= playbackFrames.length - 1) {
      setIsPlaybackPlaying(false);
      return;
    }

    const timerId = window.setTimeout(() => {
      setPlaybackIndex((current) => Math.min(current + 1, playbackFrames.length - 1));
    }, 1300);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isPlaybackPlaying, playbackFrames.length, playbackIndex]);

  function clearValidationFeedback() {
    setValidationErrors({});
    setValidationSummary([]);
  }

  function applyScenario(scenario: SimulationRequest) {
    setPc1(scenario.pc1);
    setPc2(scenario.pc2);
    setRouter(scenario.router);
    setPacket(scenario.packet);
    clearValidationFeedback();
  }

  async function runSimulation() {
    const validation = validateSimulationInput(requestPayload);
    if (!validation.valid) {
      setValidationErrors(validation.fieldErrors);
      setValidationSummary(Array.from(new Set(validation.summary)));
      setActiveModal("config");
      return;
    }

    clearValidationFeedback();
    setIsLoading(true);
    setApiError(null);
    setResult(null);
    setPlaybackIndex(0);
    setIsPlaybackPlaying(false);

    try {
      const simulation = await simulatePacket(requestPayload);
      setResult(simulation);
      setActiveModal("playback");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Error desconocido al simular el paquete.");
      setActiveModal("result");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSimulation();
  }

  function exportReport(format: "json" | "txt") {
    if (!result && !apiError) {
      return;
    }

    const reportData = {
      generatedAt: new Date().toISOString(),
      frontendMode: useMockMode ? "mock" : "backend",
      request: requestPayload,
      result,
      apiError
    };

    const suffix = new Date().toISOString().replace(/:/g, "-");
    if (format === "json") {
      downloadFile(
        `routesim-report-${suffix}.json`,
        JSON.stringify(reportData, null, 2),
        "application/json;charset=utf-8"
      );
      return;
    }

    downloadFile(
      `routesim-report-${suffix}.txt`,
      buildTextReport(reportData),
      "text/plain;charset=utf-8"
    );
  }

  const summaryTone =
    apiError || result?.delivered === false ? "summary-error" : result?.delivered ? "summary-ok" : "summary-idle";
  const summaryLabel = apiError
    ? "Error de simulacion"
    : result
      ? result.resultLabel
      : "Sin simulacion ejecutada";
  const summaryPath =
    result?.reachedPath && result.reachedPath.length > 0 ? result.reachedPath.join(" -> ") : "Aun sin recorrido";

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="hero-kicker">Finite-state networking lab</p>
        <h1>RouteSim Automata</h1>
        <p>
          Configura una red basica, envia un paquete desde PC1 hasta PC2 y observa el recorrido, el protocolo detectado
          y el resultado de la simulacion.
        </p>
        {useMockMode && <p className="mode-chip">Modo mock activo para demos visuales</p>}
      </header>

      <NetworkDiagram
        pc1={pc1}
        pc2={pc2}
        router={router}
        path={canonicalPath}
        reachedPath={result ? animatedReachedPath : []}
        delivered={result?.delivered ?? null}
        isLoading={isLoading}
        packetNode={activeFrame?.packetNode ?? null}
        activeLinkIndex={activeLinkIndex}
        playbackComplete={playbackComplete}
      />

      <section className="panel control-hub">
        <header className="panel-header">
          <h2>Centro de Control Compacto</h2>
          <p>Usa popups para editar configuracion y explorar detalles sin saturar la pantalla.</p>
        </header>

        <div className="hub-grid">
          <article className={`summary-card ${summaryTone}`}>
            <p className="summary-kicker">Estado actual</p>
            <h3>{summaryLabel}</h3>
            <p className="summary-text">{apiError ?? result?.reason ?? "Presiona Simular paquete para ver el resultado."}</p>
          </article>

          <div className="summary-mini-grid">
            <article className="mini-card">
              <p>Protocolo</p>
              <strong>{result?.detectedProtocol ?? "-"}</strong>
            </article>
            <article className="mini-card">
              <p>Paso actual</p>
              <strong>
                {playbackFrames.length > 0 ? `${playbackIndex + 1}/${playbackFrames.length}` : "-"}
              </strong>
            </article>
            <article className="mini-card mini-card-wide">
              <p>Recorrido</p>
              <strong>{summaryPath}</strong>
            </article>
          </div>
        </div>

        <div className="hub-actions">
          <button className="hub-button hub-primary" type="button" onClick={() => setActiveModal("config")}>
            Configurar red
          </button>
          <button className="hub-button" type="button" onClick={() => applyScenario(demoSuccessScenario)}>
            Demo exito
          </button>
          <button className="hub-button" type="button" onClick={() => applyScenario(demoFailureScenario)}>
            Demo error
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("playback")}>
            Ver transiciones
          </button>
          <button className="hub-button" type="button" disabled={!result && !apiError} onClick={() => setActiveModal("result")}>
            Ver resultado
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("steps")}>
            Ver pasos
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("automata")}>
            Ver automatas
          </button>
          <button className="hub-button" type="button" disabled={!result && !apiError} onClick={() => exportReport("json")}>
            Exportar JSON
          </button>
          <button className="hub-button" type="button" disabled={!result && !apiError} onClick={() => exportReport("txt")}>
            Exportar TXT
          </button>
          <button className="simulate-button" type="button" onClick={() => void runSimulation()} disabled={isLoading}>
            {isLoading ? "Simulando..." : "Simular paquete"}
          </button>
        </div>
      </section>

      <PopupModal
        open={activeModal === "config"}
        title="Configuracion de Red y Paquete"
        subtitle="Edita datos de PC1, PC2, Router y paquete en un solo popup."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <form className="config-popup-form" onSubmit={handleSubmit}>
          {validationSummary.length > 0 && (
            <div className="validation-summary" role="alert">
              <p>Corrige estos puntos antes de simular:</p>
              <ul>
                {validationSummary.map((message, index) => (
                  <li key={`${message}-${index}`}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="config-grid">
            <PcConfigForm
              title="PC1"
              config={pc1}
              onChange={(next) => {
                setPc1(next);
                clearValidationFeedback();
              }}
              errors={{
                ip: validationErrors["pc1.ip"],
                mask: validationErrors["pc1.mask"],
                gateway: validationErrors["pc1.gateway"]
              }}
            />
            <PcConfigForm
              title="PC2"
              config={pc2}
              onChange={(next) => {
                setPc2(next);
                clearValidationFeedback();
              }}
              errors={{
                ip: validationErrors["pc2.ip"],
                mask: validationErrors["pc2.mask"],
                gateway: validationErrors["pc2.gateway"]
              }}
            />
            <RouterConfigForm
              config={router}
              onChange={(next) => {
                setRouter(next);
                clearValidationFeedback();
              }}
              errors={{
                eth0: {
                  ip: validationErrors["router.eth0.ip"],
                  mask: validationErrors["router.eth0.mask"]
                },
                eth1: {
                  ip: validationErrors["router.eth1.ip"],
                  mask: validationErrors["router.eth1.mask"]
                }
              }}
            />
            <PacketForm
              config={packet}
              onChange={(next) => {
                setPacket(next);
                clearValidationFeedback();
              }}
              errors={{
                transport: validationErrors["packet.transport"],
                destinationPort: validationErrors["packet.destinationPort"]
              }}
            />
          </div>
          <div className="simulate-row">
            <button className="simulate-button" type="submit" disabled={isLoading}>
              {isLoading ? "Simulando..." : "Simular paquete"}
            </button>
            <p className="muted-copy">El frontend valida, envia al backend y renderiza la respuesta.</p>
          </div>
        </form>
      </PopupModal>

      <PopupModal
        open={activeModal === "playback"}
        title="Reproduccion de Transiciones"
        subtitle="Animacion del dato y explicacion de cada salto del automata."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <TransitionPlayback
          frames={playbackFrames}
          currentIndex={playbackIndex}
          isPlaying={isPlaybackPlaying}
          onTogglePlay={() => {
            if (playbackFrames.length === 0) {
              return;
            }

            if (playbackIndex >= playbackFrames.length - 1) {
              setPlaybackIndex(0);
              setIsPlaybackPlaying(true);
              return;
            }

            setIsPlaybackPlaying((current) => !current);
          }}
          onReset={() => {
            setPlaybackIndex(0);
            setIsPlaybackPlaying(false);
          }}
          onStepBack={() => {
            setPlaybackIndex((current) => Math.max(0, current - 1));
            setIsPlaybackPlaying(false);
          }}
          onStepForward={() => {
            setPlaybackIndex((current) => Math.min(playbackFrames.length - 1, current + 1));
            setIsPlaybackPlaying(false);
          }}
          onJumpTo={(index) => {
            const clamped = Math.max(0, Math.min(index, playbackFrames.length - 1));
            setPlaybackIndex(clamped);
            setIsPlaybackPlaying(false);
          }}
        />
      </PopupModal>

      <PopupModal
        open={activeModal === "result"}
        title="Resultado de Simulacion"
        subtitle="Resumen de entrega, protocolo detectado y motivo."
        size="md"
        onClose={() => setActiveModal(null)}
      >
        <SimulationResult result={result} apiError={apiError} isLoading={isLoading} />
      </PopupModal>

      <PopupModal
        open={activeModal === "steps"}
        title="Pasos Explicados"
        subtitle="Detalle educativo de cada verificacion realizada."
        size="lg"
        onClose={() => setActiveModal(null)}
      >
        <StepsTimeline steps={result?.steps ?? []} />
      </PopupModal>

      <PopupModal
        open={activeModal === "automata"}
        title="Trazas de Automatas"
        subtitle="Estados y transiciones de red y protocolo."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <div className="modal-automata-grid">
          <AutomataTrace title="Recorrido del automata de red" transitions={result?.networkAutomataTrace ?? []} />
          <AutomataTrace
            title="Recorrido del automata de protocolo"
            transitions={result?.protocolAutomataTrace ?? []}
          />
        </div>
      </PopupModal>
    </main>
  );
}

function readStoredConfiguration(): StoredConfiguration | null {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (!isStoredConfiguration(parsed)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function persistConfiguration(config: StoredConfiguration) {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota/privacy mode errors.
  }
}

function isStoredConfiguration(value: unknown): value is StoredConfiguration {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return Boolean(record.pc1 && record.pc2 && record.router && record.packet);
}

function downloadFile(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildTextReport(payload: {
  generatedAt: string;
  frontendMode: string;
  request: SimulationRequest;
  result: SimulationResponse | null;
  apiError: string | null;
}): string {
  const lines: string[] = [];

  lines.push("RouteSim Automata - Reporte de Simulacion");
  lines.push(`Generado: ${payload.generatedAt}`);
  lines.push(`Modo frontend: ${payload.frontendMode}`);
  lines.push("");
  lines.push("Configuracion:");
  lines.push(`PC1: ${payload.request.pc1.ip} / ${payload.request.pc1.mask} GW ${payload.request.pc1.gateway}`);
  lines.push(`PC2: ${payload.request.pc2.ip} / ${payload.request.pc2.mask} GW ${payload.request.pc2.gateway}`);
  lines.push(`Router eth0: ${payload.request.router.eth0.ip} / ${payload.request.router.eth0.mask}`);
  lines.push(`Router eth1: ${payload.request.router.eth1.ip} / ${payload.request.router.eth1.mask}`);
  lines.push(`Paquete: ${payload.request.packet.transport} puerto ${payload.request.packet.destinationPort || "N/A"}`);
  lines.push("");

  if (payload.apiError) {
    lines.push("Error de API:");
    lines.push(payload.apiError);
    return lines.join("\n");
  }

  if (!payload.result) {
    lines.push("Sin resultado de simulacion.");
    return lines.join("\n");
  }

  lines.push(`Resultado: ${payload.result.resultLabel}`);
  lines.push(`Entregado: ${payload.result.delivered ? "Si" : "No"}`);
  lines.push(`Camino alcanzado: ${payload.result.reachedPath.join(" -> ")}`);
  lines.push(`Protocolo detectado: ${payload.result.detectedProtocol}`);
  lines.push(`Motivo: ${payload.result.reason}`);
  lines.push("");
  lines.push("Pasos:");
  payload.result.steps.forEach((step) => {
    lines.push(`- [${step.status}] ${step.description}`);
  });
  lines.push("");
  lines.push("Automata de red:");
  payload.result.networkAutomataTrace.forEach((item) => {
    lines.push(`- ${item.from} --${item.symbol}--> ${item.to} (${item.status})`);
  });
  lines.push("");
  lines.push("Automata de protocolo:");
  payload.result.protocolAutomataTrace.forEach((item) => {
    lines.push(`- ${item.from} --${item.symbol}--> ${item.to} (${item.status})`);
  });

  return lines.join("\n");
}
