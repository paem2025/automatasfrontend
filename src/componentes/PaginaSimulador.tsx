import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  recorridoCanonico,
  configuracionPredeterminadaPaquete,
  configuracionPredeterminadaPc1,
  configuracionPredeterminadaPc2,
  configuracionPredeterminadaEnrutador,
  escenarioDemostracionErrorRed,
  escenarioDemostracionErrorProtocolo,
  escenarioDemostracionCorrecto
} from "../datos/configuracionPredeterminada";
import { construirCuadrosReproduccion } from "../datos/cuadrosReproduccion";
import { simularPaquete } from "../servicios/apiSimulacion";
import { ErroresCamposValidacion } from "../tipos/validacionFormulario";
import { ConfiguracionPaquete, ConfiguracionPc, ConfiguracionEnrutador, SolicitudSimulacion, RespuestaSimulacion } from "../tipos/simulacion";
import {
  formatearTransicionAutomata,
  formatearRecorridoRed,
  formatearNombreProtocolo,
  formatearResultadoProtocolo,
  formatearEtiquetaEstado
} from "../utilidades/etiquetasVisuales";
import { validarEntradaSimulacion } from "../utilidades/validarEntradaSimulacion";
import { esConfiguracionPersistida } from "../utilidades/validarConfiguracionPersistida";
import RecorridoAutomata from "./RecorridoAutomata";
import ComparacionEscenarios from "./ComparacionEscenarios";
import ExplicacionError from "./ExplicacionError";
import DiagramaRed from "./DiagramaRed";
import FormularioPaquete from "./FormularioPaquete";
import FormularioConfigPc from "./FormularioConfigPc";
import ModalEmergente from "./ModalEmergente";
import FormularioConfigRouter from "./FormularioConfigRouter";
import ResultadoSimulacion from "./ResultadoSimulacion";
import LineaTiempoPasos from "./LineaTiempoPasos";
import ReproduccionTransiciones from "./ReproduccionTransiciones";
import AnalisisDecidibilidad from "./AnalisisDecidibilidad";

const usarModoSimulado = import.meta.env.VITE_USE_MOCK === "true";
const CLAVE_ALMACENAMIENTO_CONFIGURACION = "simulador_automatas_red_config_v1";

type VistaModal =
  | "config"
  | "playback"
  | "result"
  | "steps"
  | "networkAutomata"
  | "protocolAutomata"
  | "decidabilityAnalysis"
  | "scenarioComparison"
  | "errorDetails"
  | null;

type EscenarioSeleccionado = "success" | "failure" | "protocolFailure" | null;

type ConfiguracionAlmacenada = SolicitudSimulacion;
type VersionModelo = "original" | "revised";

export default function PaginaSimulador() {
  const [initialConfiguration] = useState<ConfiguracionAlmacenada>(() =>
    leerConfiguracionAlmacenada() ?? {
      pc1: configuracionPredeterminadaPc1,
      pc2: configuracionPredeterminadaPc2,
      router: configuracionPredeterminadaEnrutador,
      packet: configuracionPredeterminadaPaquete
    }
  );
  const [pc1, setPc1] = useState<ConfiguracionPc>(initialConfiguration.pc1);
  const [pc2, setPc2] = useState<ConfiguracionPc>(initialConfiguration.pc2);
  const [router, setRouter] = useState<ConfiguracionEnrutador>(initialConfiguration.router);
  const [packet, setPacket] = useState<ConfiguracionPaquete>(initialConfiguration.packet);

  const [result, setResult] = useState<RespuestaSimulacion | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<VistaModal>(null);
  const [playbackIndex, setPlaybackIndex] = useState(0);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);
  const [shouldRevealResultOnPlaybackEnd, setShouldRevealResultOnPlaybackEnd] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ErroresCamposValidacion>({});
  const [validationSummary, setValidationSummary] = useState<string[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<EscenarioSeleccionado>(null);
  const [modelVersion, setModelVersion] = useState<VersionModelo>("original");

  const requestPayload = useMemo<SolicitudSimulacion>(
    () => ({
      pc1,
      pc2,
      router,
      packet
    }),
    [packet, pc1, pc2, router]
  );

  const selectedNetworkAutomata =
    modelVersion === "revised" ? result?.revisedNetworkAutomata : result?.networkAutomata;
  const selectedNetworkTrace =
    modelVersion === "revised" ? result?.revisedNetworkAutomataTrace ?? [] : result?.networkAutomataTrace ?? [];

  const playbackFrames = useMemo(() => {
    if (!result) {
      return [];
    }
    return construirCuadrosReproduccion(result);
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
    guardarConfiguracion({
      pc1,
      pc2,
      router,
      packet
    });
  }, [packet, pc1, pc2, router]);

  useEffect(() => {
    if (!isPlaybackPlaying || playbackFrames.length === 0) {
      return;
    }

    if (playbackIndex >= playbackFrames.length - 1) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const nextIndex = Math.min(playbackIndex + 1, playbackFrames.length - 1);
      setPlaybackIndex(nextIndex);
      if (nextIndex >= playbackFrames.length - 1) {
        setIsPlaybackPlaying(false);
      }
    }, 1300);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isPlaybackPlaying, playbackFrames.length, playbackIndex]);

  useEffect(() => {
    if (!shouldRevealResultOnPlaybackEnd || activeModal !== "playback" || !playbackComplete) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setShouldRevealResultOnPlaybackEnd(false);
      setActiveModal("result");
    }, 500);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [activeModal, playbackComplete, shouldRevealResultOnPlaybackEnd]);

  function clearValidationFeedback() {
    setValidationErrors({});
    setValidationSummary([]);
  }

  function applyScenario(scenario: SolicitudSimulacion, selection: Exclude<EscenarioSeleccionado, null>) {
    setPc1(scenario.pc1);
    setPc2(scenario.pc2);
    setRouter(scenario.router);
    setPacket(scenario.packet);
    setSelectedScenario(selection);
    setResult(null);
    setApiError(null);
    setPlaybackIndex(0);
    setIsPlaybackPlaying(false);
    setShouldRevealResultOnPlaybackEnd(false);
    clearValidationFeedback();
  }

  async function runSimulation() {
    const validation = validarEntradaSimulacion(requestPayload);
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
    setShouldRevealResultOnPlaybackEnd(false);

    try {
      const simulation = await simularPaquete(requestPayload);
      setShouldRevealResultOnPlaybackEnd(true);
      setResult(simulation);
      setPlaybackIndex(0);
      setIsPlaybackPlaying(true);
      setActiveModal("playback");
    } catch (error) {
      setShouldRevealResultOnPlaybackEnd(false);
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

  function exportTextReport() {
    if (!result && !apiError) {
      return;
    }

    const reportData = {
      generatedAt: new Date().toISOString(),
      frontendMode: usarModoSimulado ? "demo" : "servicio",
      request: requestPayload,
      result,
      apiError
    };

    const suffix = new Date().toISOString().replace(/:/g, "-");
    descargarArchivo(
      `simulador-automatas-red-reporte-${suffix}.txt`,
      construirInformeTexto(reportData),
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
    result?.reachedPath && result.reachedPath.length > 0 ? formatearRecorridoRed(result.reachedPath) : "Aun sin recorrido";
  const hasErrorDetails = Boolean(apiError || result?.delivered === false);

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="hero-kicker">Laboratorio de automatas finitos en redes</p>
        <h1>Simulador de Automatas de Red</h1>
        <p>
          Configura una red basica, envia un paquete desde PC1 hasta PC2 y observa el recorrido, el protocolo detectado
          y el resultado de la simulacion.
        </p>
        {usarModoSimulado && <p className="mode-chip">Modo demo activo para pruebas visuales</p>}
      </header>

      <section className="model-version-panel" aria-label="Version del modelo formal">
        <div>
          <p className="hero-kicker">Evolucion del proyecto</p>
          <h2>{modelVersion === "original" ? "Version original" : "Version revisada"}</h2>
          <p>
            {modelVersion === "original"
              ? "Conserva el modelo presentado inicialmente: el AFD de red tambien incluye transporte y puerto."
              : "Separa responsabilidades: red procesa conectividad y ARP; protocolo procesa transporte, puerto y servicio. Tambien muestra el lenguaje y la palabra consumida."}
          </p>
        </div>
        <div className="model-version-switch" role="group" aria-label="Elegir version">
          <button className={modelVersion === "original" ? "is-active" : ""} type="button" onClick={() => setModelVersion("original")}>
            Ver original
          </button>
          <button className={modelVersion === "revised" ? "is-active" : ""} type="button" onClick={() => setModelVersion("revised")}>
            Ver revisada
          </button>
        </div>
      </section>

      <DiagramaRed
        pc1={pc1}
        pc2={pc2}
        router={router}
        path={recorridoCanonico}
        reachedPath={result ? animatedReachedPath : []}
        delivered={result?.networkAccepted ?? null}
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
              <strong>{result ? formatearNombreProtocolo(result.detectedProtocol) : "-"}</strong>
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
          <button
            className={`hub-button scenario-button scenario-button-success ${
              selectedScenario === "success" ? "is-selected" : ""
            }`}
            type="button"
            aria-pressed={selectedScenario === "success"}
            onClick={() => applyScenario(escenarioDemostracionCorrecto, "success")}
          >
            {selectedScenario === "success" ? "✓ Caso correcto cargado" : "Caso correcto"}
          </button>
          <button
            className={`hub-button scenario-button scenario-button-failure ${
              selectedScenario === "failure" ? "is-selected" : ""
            }`}
            type="button"
            aria-pressed={selectedScenario === "failure"}
            onClick={() => applyScenario(escenarioDemostracionErrorRed, "failure")}
          >
            {selectedScenario === "failure" ? "✓ Caso con error cargado" : "Caso con error"}
          </button>
          <button
            className={`hub-button scenario-button scenario-button-protocol ${
              selectedScenario === "protocolFailure" ? "is-selected" : ""
            }`}
            type="button"
            aria-pressed={selectedScenario === "protocolFailure"}
            onClick={() => applyScenario(escenarioDemostracionErrorProtocolo, "protocolFailure")}
          >
            {selectedScenario === "protocolFailure"
              ? "✓ Caso de protocolo cargado"
              : "Error de protocolo"}
          </button>
          <button
            className="hub-button scenario-compare-button"
            type="button"
            onClick={() => setActiveModal("scenarioComparison")}
          >
            Comparar casos
          </button>
          {selectedScenario && (
            <span
              className={`scenario-confirmation scenario-confirmation-${selectedScenario}`}
              role="status"
              aria-live="polite"
            >
              Configuración cargada. Ahora presioná “Simular paquete”.
            </span>
          )}
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("playback")}>
            Ver transiciones
          </button>
          <button className="hub-button" type="button" disabled={!result && !apiError} onClick={() => setActiveModal("result")}>
            Ver resultado
          </button>
          <button className="hub-button" type="button" disabled={!hasErrorDetails} onClick={() => setActiveModal("errorDetails")}>
            Explicar error
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("steps")}>
            Ver pasos
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("networkAutomata")}>
            Automata de red
          </button>
          <button className="hub-button" type="button" disabled={!result} onClick={() => setActiveModal("protocolAutomata")}>
            Automata de protocolo
          </button>
          <button className="hub-button decidability-button" type="button" disabled={!result} onClick={() => setActiveModal("decidabilityAnalysis")}>
            Análisis de decidibilidad
          </button>
          <button className="hub-button" type="button" disabled={!result && !apiError} onClick={exportTextReport}>
            Exportar TXT
          </button>
          <button className="simulate-button" type="button" onClick={() => void runSimulation()} disabled={isLoading}>
            {isLoading ? "Simulando..." : "Simular paquete"}
          </button>
        </div>
      </section>

      <ModalEmergente
        open={activeModal === "config"}
        title="Configuracion de Red y Paquete"
        subtitle="Edita datos de PC1, PC2, enrutador y paquete en un solo popup."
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
            <FormularioConfigPc
              title="PC1"
              config={pc1}
              onChange={(next) => {
                setPc1(next);
                setSelectedScenario(null);
                clearValidationFeedback();
              }}
              errors={{
                ip: validationErrors["pc1.ip"],
                mask: validationErrors["pc1.mask"],
                gateway: validationErrors["pc1.gateway"]
              }}
            />
            <FormularioConfigPc
              title="PC2"
              config={pc2}
              onChange={(next) => {
                setPc2(next);
                setSelectedScenario(null);
                clearValidationFeedback();
              }}
              errors={{
                ip: validationErrors["pc2.ip"],
                mask: validationErrors["pc2.mask"],
                gateway: validationErrors["pc2.gateway"]
              }}
            />
            <FormularioConfigRouter
              config={router}
              onChange={(next) => {
                setRouter(next);
                setSelectedScenario(null);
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
            <FormularioPaquete
              config={packet}
              onChange={(next) => {
                setPacket(next);
                setSelectedScenario(null);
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
            <p className="muted-copy">La aplicacion valida, envia al servicio y muestra la respuesta.</p>
          </div>
        </form>
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "scenarioComparison"}
        title="Comparacion de Casos"
        subtitle="Mira que dato cambia y en que parte se detiene cada caso."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <ComparacionEscenarios />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "playback"}
        title="Reproduccion de Transiciones"
        subtitle="Animacion del dato y explicacion de cada salto del automata."
        size="xl"
        onClose={() => {
          setShouldRevealResultOnPlaybackEnd(false);
          setActiveModal(null);
        }}
      >
        <ReproduccionTransiciones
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
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "result"}
        title="Resultado de Simulacion"
        subtitle="Resumen de entrega y accesos a los automatas."
        size="md"
        onClose={() => setActiveModal(null)}
      >
        <ResultadoSimulacion
          result={result}
          apiError={apiError}
          isLoading={isLoading}
          onOpenErrorDetails={() => setActiveModal("errorDetails")}
          onOpenNetworkAutomata={() => setActiveModal("networkAutomata")}
          onOpenProtocolAutomata={() => setActiveModal("protocolAutomata")}
        />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "steps"}
        title="Pasos Explicados"
        subtitle="Detalle educativo de cada verificacion realizada."
        size="lg"
        onClose={() => setActiveModal(null)}
      >
        <LineaTiempoPasos steps={result?.steps ?? []} />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "errorDetails"}
        title="Explicacion del Error"
        subtitle="Motivo exacto, punto de corte y valores que conviene revisar."
        size="lg"
        onClose={() => setActiveModal(null)}
      >
        <ExplicacionError apiError={apiError} request={requestPayload} result={result} />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "networkAutomata"}
        title="Automata de Red"
        subtitle="Estados q, transiciones de enrutamiento y aceptacion o rechazo."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <RecorridoAutomata
          automata={selectedNetworkAutomata}
          title={`Recorrido del automata de red · ${modelVersion === "revised" ? "version revisada" : "version original"}`}
          transitions={selectedNetworkTrace}
          languageAnalysis={modelVersion === "revised" ? result?.revisedNetworkLanguage : undefined}
        />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "decidabilityAnalysis"}
        title="Análisis de Decidibilidad"
        subtitle="Decide si el AFD de red acepta la palabra generada por la simulación actual."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <AnalisisDecidibilidad
          automata={selectedNetworkAutomata}
          traza={selectedNetworkTrace}
          versionModelo={modelVersion}
        />
      </ModalEmergente>

      <ModalEmergente
        open={activeModal === "protocolAutomata"}
        title="Automata de Protocolo"
        subtitle="Estados p, transiciones del protocolo y servicio detectado."
        size="xl"
        onClose={() => setActiveModal(null)}
      >
        <RecorridoAutomata
          automata={modelVersion === "revised" ? result?.revisedProtocolAutomata : result?.protocolAutomata}
          title={`Recorrido del automata de protocolo · ${modelVersion === "revised" ? "version revisada" : "version original"}`}
          transitions={modelVersion === "revised" ? result?.revisedProtocolAutomataTrace ?? [] : result?.protocolAutomataTrace ?? []}
          languageAnalysis={modelVersion === "revised" ? result?.revisedProtocolLanguage : undefined}
        />
      </ModalEmergente>
    </main>
  );
}

function leerConfiguracionAlmacenada(): ConfiguracionAlmacenada | null {
  try {
    const raw = localStorage.getItem(CLAVE_ALMACENAMIENTO_CONFIGURACION);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (!esConfiguracionPersistida(parsed)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function guardarConfiguracion(config: ConfiguracionAlmacenada) {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO_CONFIGURACION, JSON.stringify(config));
  } catch {
    // Ignore storage quota/privacy mode errors.
  }
}

function descargarArchivo(fileName: string, content: string, mimeType: string) {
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

function construirInformeTexto(payload: {
  generatedAt: string;
  frontendMode: string;
  request: SolicitudSimulacion;
  result: RespuestaSimulacion | null;
  apiError: string | null;
}): string {
  const lines: string[] = [];

  lines.push("Simulador de Automatas de Red - Reporte de Simulacion");
  lines.push(`Generado: ${payload.generatedAt}`);
  lines.push(`Modo de ejecucion: ${payload.frontendMode}`);
  lines.push("");
  lines.push("Configuracion:");
  lines.push(`PC1: ${payload.request.pc1.ip} / ${payload.request.pc1.mask} puerta de enlace ${payload.request.pc1.gateway}`);
  lines.push(`PC2: ${payload.request.pc2.ip} / ${payload.request.pc2.mask} puerta de enlace ${payload.request.pc2.gateway}`);
  lines.push(`Enrutador eth0: ${payload.request.router.eth0.ip} / ${payload.request.router.eth0.mask}`);
  lines.push(`Enrutador eth1: ${payload.request.router.eth1.ip} / ${payload.request.router.eth1.mask}`);
  lines.push(
    `Paquete: ${payload.request.packet.transport}${
      payload.request.packet.transport === "ICMP"
        ? " (sin puerto)"
        : ` puerto ${payload.request.packet.destinationPort || "N/A"}`
    }`
  );
  lines.push(
    `Servicio destino: ${
      payload.request.packet.destinationService === "TCP_PORT_CLOSED"
        ? "Puerto TCP cerrado"
        : payload.request.packet.destinationService === "ICMP_TIMEOUT"
          ? "ICMP sin respuesta"
          : "Disponible"
    }`
  );
  lines.push("");

  if (payload.apiError) {
    lines.push("Error del servicio:");
    lines.push(payload.apiError);
    return lines.join("\n");
  }

  if (!payload.result) {
    lines.push("Sin resultado de simulacion.");
    return lines.join("\n");
  }

  lines.push(`Resultado: ${payload.result.resultLabel}`);
  lines.push(`Entregado: ${payload.result.delivered ? "Si" : "No"}`);
  lines.push(`Automata de red: ${payload.result.networkAccepted ? "Aceptado" : "Rechazado"}`);
  lines.push(`Automata de protocolo: ${formatearResultadoProtocolo(payload.result.networkAccepted, payload.result.protocolAccepted)}`);
  lines.push(`Recorrido alcanzado: ${formatearRecorridoRed(payload.result.reachedPath)}`);
  lines.push(`Servicio inferido por puerto: ${formatearNombreProtocolo(payload.result.detectedProtocol)}`);
  lines.push(`Motivo: ${payload.result.reason}`);
  lines.push("");
  lines.push("Pasos:");
  payload.result.steps.forEach((step) => {
    lines.push(`- [${formatearEtiquetaEstado(step.status)}] ${step.description}`);
  });
  lines.push("");
  lines.push("Automata de red:");
  payload.result.networkAutomataTrace.forEach((item) => {
    lines.push(`- ${formatearTransicionAutomata(item)} (${formatearEtiquetaEstado(item.status)})`);
  });
  lines.push("");
  lines.push("Automata de protocolo:");
  payload.result.protocolAutomataTrace.forEach((item) => {
    lines.push(`- ${formatearTransicionAutomata(item)} (${formatearEtiquetaEstado(item.status)})`);
  });

  return lines.join("\n");
}
