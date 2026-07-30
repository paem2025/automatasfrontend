import { useEffect, useRef } from "react";
import { CuadroReproduccion } from "../datos/cuadrosReproduccion";
import {
  formatearEstadoAutomata,
  formatearNombreDispositivo,
  formatearSimboloTransicion
} from "../utilidades/etiquetasVisuales";

interface PropiedadesReproduccionTransiciones {
  frames: CuadroReproduccion[];
  currentIndex: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onJumpTo: (index: number) => void;
}

export default function ReproduccionTransiciones({
  frames,
  currentIndex,
  isPlaying,
  onTogglePlay,
  onReset,
  onStepBack,
  onStepForward,
  onJumpTo
}: PropiedadesReproduccionTransiciones) {
  const currentFrame = frames[currentIndex] ?? null;
  const progress = frames.length > 1 ? (currentIndex / (frames.length - 1)) * 100 : 0;
  const indexedFrames = frames.map((frame, index) => ({ frame, index }));
  const networkFrames = indexedFrames.filter(({ frame }) => frame.kind === "network");
  const protocolFrames = indexedFrames.filter(({ frame }) => frame.kind === "protocol");

  return (
    <section className="panel panel-wide transition-panel">
      <header className="panel-header">
        <h2>Reproduccion Visual de Transiciones</h2>
        <p>Observa como avanza el dato por la red y por el automata en tiempo real.</p>
      </header>

      {frames.length === 0 ? (
        <p className="muted-copy">Ejecuta una simulacion para activar la reproduccion paso a paso.</p>
      ) : (
        <>
          <div className="transition-controls">
            <button className="control-button" type="button" onClick={onReset}>
              Reiniciar
            </button>
            <button className="control-button" type="button" onClick={onStepBack} disabled={currentIndex === 0}>
              Paso anterior
            </button>
            <button className="control-button control-button-primary" type="button" onClick={onTogglePlay}>
              {isPlaying ? "Pausar" : "Reproducir"}
            </button>
            <button
              className="control-button"
              type="button"
              onClick={onStepForward}
              disabled={currentIndex >= frames.length - 1}
            >
              Paso siguiente
            </button>
            <p className="control-caption">
              Paso {currentIndex + 1} de {frames.length}
            </p>
          </div>

          <div className="progress-track">
            <div className="progress-value" style={{ width: `${progress}%` }} />
          </div>

          {currentFrame && (
            <div className="transition-highlight">
              <p className="transition-kind">
                {currentFrame.kind === "network" ? "Automata de red" : "Automata de protocolo"}
              </p>
              <code className={`transition-code transition-${currentFrame.transition.status}`}>
                {currentFrame.title}
              </code>
              <p className="transition-explanation">{currentFrame.explanation}</p>
              <p className="transition-node">
                Dato ubicado en: <strong>{formatearNombreDispositivo(currentFrame.packetNode)}</strong>
              </p>
            </div>
          )}

          <div className="playback-automata">
            <CarrilReproduccionAutomata
              title="Automata de red"
              kind="network"
              frames={networkFrames}
              currentIndex={currentIndex}
              onJumpTo={onJumpTo}
            />
            <CarrilReproduccionAutomata
              title="Automata de protocolo"
              kind="protocol"
              frames={protocolFrames}
              currentIndex={currentIndex}
              onJumpTo={onJumpTo}
            />
          </div>
        </>
      )}
    </section>
  );
}

interface CuadroReproduccionIndexado {
  frame: CuadroReproduccion;
  index: number;
}

interface PropiedadesCarrilReproduccionAutomata {
  title: string;
  kind: CuadroReproduccion["kind"];
  frames: CuadroReproduccionIndexado[];
  currentIndex: number;
  onJumpTo: (index: number) => void;
}

function CarrilReproduccionAutomata({
  title,
  kind,
  frames,
  currentIndex,
  onJumpTo
}: PropiedadesCarrilReproduccionAutomata) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!frames.some(({ index }) => index === currentIndex)) {
      return;
    }

    const currentState = scrollRef.current?.querySelector<HTMLElement>(
      `[data-playback-index="${currentIndex}"]`
    );
    currentState?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center"
    });
  }, [currentIndex, frames]);

  if (frames.length === 0) {
    return null;
  }

  const firstIndex = frames[0].index;
  const initialState = frames[0].frame.transition.from;
  const laneStarted = currentIndex >= firstIndex;

  return (
    <section className={`playback-lane playback-lane-${kind}`}>
      <header className="playback-lane-header">
        <span className="playback-lane-dot" aria-hidden="true" />
        <h3>{title}</h3>
        <span>{frames.length} transiciones</span>
      </header>

      <div className="playback-lane-scroll" ref={scrollRef}>
        <div className="playback-lane-track">
          <button
            type="button"
            className={`playback-state playback-state-initial ${
              laneStarted ? "playback-state-done" : "playback-state-pending"
            }`}
            onClick={() => onJumpTo(firstIndex)}
            aria-label={`Ir al estado inicial ${formatearEstadoAutomata(initialState)}`}
          >
            <span>{formatearEstadoAutomata(initialState)}</span>
            <small>Inicial</small>
          </button>

          {frames.map(({ frame, index }, laneIndex) => {
            const isCurrent = index === currentIndex;
            const isDone = index < currentIndex;
            const isError = frame.transition.status === "error";
            const isAccepted =
              laneIndex === frames.length - 1 && frame.transition.status === "ok";
            const progressClass = isCurrent
              ? "playback-current"
              : isDone
                ? "playback-done"
                : "playback-pending";

            return (
              <div
                className={`playback-transition-unit ${progressClass} ${
                  isError ? "playback-transition-error" : ""
                }`}
                key={frame.id}
              >
                <button
                  type="button"
                  className="playback-arrow"
                  onClick={() => onJumpTo(index)}
                  aria-label={`Ir a la transicion ${formatearSimboloTransicion(frame.transition.symbol)}`}
                >
                  <span className="playback-arrow-label">
                    {formatearSimboloTransicion(frame.transition.symbol)}
                  </span>
                  <span className="playback-arrow-line" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className={`playback-state ${
                    isCurrent
                      ? "playback-state-current"
                      : isDone
                        ? "playback-state-done"
                        : "playback-state-pending"
                  } ${isError ? "playback-state-error" : ""} ${
                    isAccepted ? "playback-state-accepted" : ""
                  }`}
                  onClick={() => onJumpTo(index)}
                  aria-current={isCurrent ? "step" : undefined}
                  data-playback-index={index}
                >
                  <span>{formatearEstadoAutomata(frame.transition.to)}</span>
                  {isError && <small>Rechazo</small>}
                  {isAccepted && <small>Aceptacion</small>}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
