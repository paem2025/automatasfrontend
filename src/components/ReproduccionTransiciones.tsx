import { PlaybackFrame } from "../data/cuadrosReproduccion";
import { formatDeviceName, formatTransitionSymbol } from "../utils/displayLabels";

interface ReproduccionTransicionesProps {
  frames: PlaybackFrame[];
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
}: ReproduccionTransicionesProps) {
  const currentFrame = frames[currentIndex] ?? null;
  const progress = frames.length > 1 ? (currentIndex / (frames.length - 1)) * 100 : 0;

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
                Dato ubicado en: <strong>{formatDeviceName(currentFrame.packetNode)}</strong>
              </p>
            </div>
          )}

          <div className="transition-stream">
            {frames.map((frame, index) => {
              const stateClass =
                index === currentIndex ? "stream-current" : index < currentIndex ? "stream-done" : "stream-pending";

              return (
                <button
                  key={frame.id}
                  type="button"
                  className={`stream-item ${stateClass}`}
                  onClick={index === currentIndex ? undefined : () => onJumpTo(index)}
                >
                  <span>{frame.kind === "network" ? "Red" : "Protocolo"}</span>
                  <code>{formatTransitionSymbol(frame.transition.symbol)}</code>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
