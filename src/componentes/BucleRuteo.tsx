import { useEffect, useState } from "react";
import {
  avanzarBucle, estadoInicialBucle, RED_DESTINO, tablasRuteo,
  type EstadoBucle, type ModoRutas, type NodoBucle
} from "../utilidades/bucleRuteo";
import "./modulosTeoria.css";

const POSICIONES: Record<NodoBucle, { x: number; y: number }> = {
  PC1: { x: 70, y: 120 },
  R1: { x: 250, y: 120 },
  R2: { x: 430, y: 120 },
  PC2: { x: 610, y: 120 }
};

const VELOCIDADES = [
  { etiqueta: "Lenta", ms: 900 },
  { etiqueta: "Normal", ms: 500 },
  { etiqueta: "Rápida", ms: 180 }
];

const TEXTO_RESULTADO: Record<EstadoBucle["resultado"], string> = {
  EN_CURSO: "En curso",
  ENTREGADO: "Entregado a PC2",
  TTL_AGOTADO: "Descartado en el router: TTL agotado",
  CICLO_DETECTADO: "Ciclo demostrado: se repitió una configuración"
};

export default function BucleRuteo() {
  const [modo, setModo] = useState<ModoRutas>("bucle");
  const [usarTtl, setUsarTtl] = useState(false);
  const [ttlInicial, setTtlInicial] = useState(8);
  const [detectarCiclos, setDetectarCiclos] = useState(false);
  const [velocidad, setVelocidad] = useState(500);
  const [corriendo, setCorriendo] = useState(false);
  const ttl = usarTtl ? ttlInicial : null;
  const [estado, setEstado] = useState<EstadoBucle>(() => estadoInicialBucle(null));
  const activo = corriendo && estado.resultado === "EN_CURSO";

  // Cambiar la configuración reinicia la ejecución.
  function reconfigurar(cambio: () => void, nuevoTtl: number | null = ttl) {
    cambio();
    setCorriendo(false);
    setEstado(estadoInicialBucle(nuevoTtl));
  }

  useEffect(() => {
    if (!activo) return;
    const id = window.setTimeout(() => setEstado(actual => avanzarBucle(actual, modo, detectarCiclos)), velocidad);
    return () => window.clearTimeout(id);
  }, [activo, estado, modo, detectarCiclos, velocidad]);

  const terminado = estado.resultado !== "EN_CURSO";
  const cicloSinObservador = !usarTtl && !detectarCiclos && modo === "bucle";
  const ultimos = [...estado.saltos].reverse();
  const posicion = POSICIONES[estado.nodo];

  function reiniciar() {
    setCorriendo(false);
    setEstado(estadoInicialBucle(ttl));
  }

  return (
    <div className="mt-modulo">
      <p className="mt-intro">
        Este ejemplo independiente tiene rutas fijas: un paquete va de <strong>PC1</strong> a <strong>PC2</strong> ({RED_DESTINO})
        por dos routers. Si R2 apunta a R1, aparece un ciclo. <strong>El paquete puede no terminar, pero podemos decidir qué ocurrirá.</strong>
        No modifica la topología de la simulación principal.
      </p>
      <p className="mt-nota">Sin TTL es un supuesto didáctico: IPv4 real utiliza TTL. Activá el observador para detectar un ciclo sin esperar indefinidamente.</p>

      <div className="mt-controles">
        <fieldset className="mt-grupo">
          <legend>Tabla de R2</legend>
          <div className="mt-segmentado">
            <button type="button" aria-pressed={modo === "correcto"} onClick={() => reconfigurar(() => setModo("correcto"))}>Ruta correcta</button>
            <button type="button" aria-pressed={modo === "bucle"} onClick={() => reconfigurar(() => setModo("bucle"))}>Ruta mal configurada</button>
          </div>
        </fieldset>
        <fieldset className="mt-grupo">
          <legend>Tiempo de vida (TTL)</legend>
          <label className="mt-check">
            <input type="checkbox" checked={usarTtl} onChange={e => { const usar = e.target.checked; reconfigurar(() => setUsarTtl(usar), usar ? ttlInicial : null); }} /> Usar TTL
          </label>
          <label className={`mt-rango ${usarTtl ? "" : "mt-apagado"}`}>
            TTL inicial: <strong>{ttlInicial}</strong>
            <input type="range" min={1} max={16} value={ttlInicial} disabled={!usarTtl} onChange={e => { const valor = Number(e.target.value); reconfigurar(() => setTtlInicial(valor), valor); }} />
          </label>
        </fieldset>
        <fieldset className="mt-grupo">
          <legend>Observador</legend>
          <label className="mt-check">
            <input type="checkbox" checked={detectarCiclos} onChange={e => { const detectar = e.target.checked; reconfigurar(() => setDetectarCiclos(detectar)); }} /> Detectar configuraciones repetidas
          </label>
          <label className="mt-rango">
            Velocidad
            <select value={velocidad} onChange={e => setVelocidad(Number(e.target.value))}>
              {VELOCIDADES.map(v => <option key={v.ms} value={v.ms}>{v.etiqueta}</option>)}
            </select>
          </label>
        </fieldset>
      </div>

      <div className="mt-escenario">
        <svg viewBox="0 0 680 230" className="mt-svg" role="img" aria-label={`Paquete en ${estado.nodo}, paso ${estado.paso}`}>
          <defs>
            <marker id="mt-flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
            </marker>
          </defs>
          <line x1={70} y1={120} x2={610} y2={120} className="mt-enlace" />
          {modo === "bucle" ? (
            <path d="M430,95 C400,20 280,20 250,95" className={`mt-retorno ${estado.vueltas > 0 ? "mt-retorno-activo" : ""}`} markerEnd="url(#mt-flecha)" />
          ) : (
            <path d="M440,120 L590,120" className="mt-ruta-ok" markerEnd="url(#mt-flecha)" />
          )}
          {modo === "bucle" && <text x={340} y={22} className="mt-etiqueta-error" textAnchor="middle">R2 reenvía {RED_DESTINO} → R1</text>}
          {(Object.keys(POSICIONES) as NodoBucle[]).map(nodo => {
            const { x, y } = POSICIONES[nodo];
            const router = nodo === "R1" || nodo === "R2";
            const activo = estado.nodo === nodo;
            return (
              <g key={nodo} className={`mt-nodo ${router ? "mt-router" : "mt-pc"} ${activo ? "mt-nodo-activo" : ""}`}>
                {router ? <circle cx={x} cy={y} r={30} /> : <rect x={x - 32} y={y - 24} width={64} height={48} rx={8} />}
                <text x={x} y={y + 5} textAnchor="middle">{nodo}</text>
              </g>
            );
          })}
          <g className={`mt-paquete mt-paquete-${estado.resultado.toLowerCase()}`} style={{ transform: `translate(${posicion.x}px, ${posicion.y - 52}px)`, transitionDuration: `${Math.min(velocidad, 600)}ms` }}>
            <rect x={-22} y={-14} width={44} height={28} rx={6} />
            <text y={5} textAnchor="middle">{estado.ttl === null ? "∞" : estado.ttl}</text>
          </g>
          <text x={340} y={205} textAnchor="middle" className="mt-pie">
            {usarTtl ? "Cada router baja el TTL antes de reenviar; con 0, descarta" : "Supuesto sin TTL: un ciclo puede continuar indefinidamente"}
          </text>
        </svg>

        <aside className="mt-panel-estado" aria-live="polite">
          <div className="mt-contadores">
            <div><span>Saltos</span><strong>{estado.saltosRealizados}</strong></div>
            <div><span>Vueltas R1↔R2</span><strong>{estado.vueltas}</strong></div>
            <div><span>TTL</span><strong>{estado.ttl ?? "—"}</strong></div>
          </div>
          <p className={`mt-veredicto mt-veredicto-${estado.resultado.toLowerCase()}`}>
            {terminado ? TEXTO_RESULTADO[estado.resultado] : activo && cicloSinObservador && estado.paso > 6
              ? "Ciclo sin observador: la animación continúa hasta que la pauses."
              : activo ? TEXTO_RESULTADO.EN_CURSO : estado.paso === 0 ? "Listo para iniciar" : "En pausa"}
          </p>
          {estado.resultado === "CICLO_DETECTADO" && (
            <p className="mt-nota">
              La configuración <code>{estado.nodo}</code> ya había aparecido en el paso {estado.repeticionDe}.
              Con las rutas fijas y el mismo paquete, el recorrido repetiría ese tramo para siempre.
              El observador se detuvo con una respuesta: «no llega, queda en un ciclo».
            </p>
          )}
          {estado.resultado === "TTL_AGOTADO" && <p className="mt-nota">Se descartó en {estado.nodo}, sin un salto adicional. Agotar el TTL no demuestra un ciclo: también puede ocurrir en una ruta correcta.</p>}
          <p className="mt-nota">Historial: últimos {ultimos.length} pasos de procesamiento. Los saltos y las vueltas son totales acumulados.</p>
          <ol className="mt-bitacora">
            {ultimos.map(s => (
              <li key={s.paso}>Paso {s.paso}: {s.descartado ? `descarte en ${s.desde}` : `${s.desde} → ${s.hacia}`}{s.ttl !== null ? ` (TTL ${s.ttl})` : ""}</li>
            ))}
          </ol>
          <div className="mt-acciones">
            <button type="button" className="hub-button hub-primary" disabled={terminado} onClick={() => setCorriendo(c => !c)}>
              {terminado ? "Ejecución finalizada" : activo ? "Pausar" : estado.paso === 0 ? "Enviar paquete" : "Continuar"}
            </button>
            <button type="button" className="hub-button" disabled={terminado || activo} onClick={() => setEstado(e => avanzarBucle(e, modo, detectarCiclos))}>
              Un paso
            </button>
            <button type="button" className="hub-button" onClick={reiniciar}>Reiniciar</button>
          </div>
        </aside>
      </div>

      <table className="mt-tabla">
        <caption>Tablas de ruteo para {RED_DESTINO}</caption>
        <thead><tr><th>Router</th><th>Destino</th><th>Siguiente salto</th></tr></thead>
        <tbody>
          {tablasRuteo[modo].map(fila => (
            <tr key={fila.router} className={fila.correcta ? "" : "mt-fila-error"}>
              <td>{fila.router}</td><td>{fila.destino}</td><td>{fila.siguienteSalto}{fila.correcta ? "" : " ⚠"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-teoria">
        <article>
          <h3>1 · Un bucle no significa indecidibilidad</h3>
          <p>
            Preguntamos: <em>«¿este paquete llega a PC2?»</em>. Responder «no llega, queda en un ciclo» también es una respuesta válida.
            Una ejecución que no termina no vuelve indecidible al problema.
          </p>
          <p>
            <strong>En este modelo el problema es decidible con y sin TTL.</strong> Con el observador activo, el análisis siempre
            termina: entrega, descarte o configuración repetida. Desactivarlo sólo deja avanzar la animación; no cambia ese hecho teórico.
          </p>
        </article>
        <article>
          <h3>2 · Por qué el observador siempre puede decidir</h3>
          <p>
            Hay <strong>finitas configuraciones</strong>: nodo actual y TTL, si está activado. Las rutas y los demás datos del paquete
            no cambian. Sin TTL, repetir un nodo repite toda la configuración y obliga a repetir el recorrido: el modelo es determinista.
          </p>
          <p>Con TTL, volver al mismo router con un valor menor no es repetir la configuración. En una red dinámica habría que modelar también todo estado que afecte al siguiente paso.</p>
          <p>En el AFD principal, aceptar una palabra finita también es decidible: se consume un símbolo por paso y al terminar se consulta F. Esta animación no demuestra la indecidibilidad del problema de la parada general.</p>
        </article>
        <article>
          <h3>3 · El TTL limita al paquete, no cambia la decidibilidad</h3>
          <p>
            PC1 → R1 no baja el TTL. Cada router lo disminuye antes de reenviar y, si llega a cero, descarta sin mover el paquete.
            Con TTL inicial k hay como máximo k − 1 reenvíos de routers: contando la salida de PC1, a lo sumo k saltos.
          </p>
          <p>
            Probá «Ruta correcta»: TTL 2 se agota en R2; TTL 3 permite llegar a PC2. El TTL garantiza el fin del recorrido,
            pero no garantiza la entrega ni identifica por sí solo la causa del descarte.
          </p>
        </article>
      </section>
    </div>
  );
}
