import { useEffect, useMemo, useState } from "react";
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
  TTL_AGOTADO: "Descartado: TTL agotado (ICMP Time Exceeded)",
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
  const sinGarantia = !usarTtl && !detectarCiclos && modo === "bucle";
  const ultimos = estado.saltos.slice(-7).reverse();
  const posicion = POSICIONES[estado.nodo];
  const vueltas = useMemo(() => estado.saltos.filter(s => s.desde === "R2" && s.hacia === "R1").length, [estado.saltos]);

  function reiniciar() {
    setCorriendo(false);
    setEstado(estadoInicialBucle(ttl));
  }

  return (
    <div className="mt-modulo">
      <p className="mt-intro">
        Un paquete viaja de <strong>PC1</strong> a <strong>PC2</strong> ({RED_DESTINO}) pasando por dos routers.
        Si R2 tiene una ruta mal cargada, el paquete vuelve a R1 una y otra vez. La pregunta es:
        <em> ¿se puede saber de antemano si una red va a terminar de procesar el paquete?</em>
      </p>

      <div className="mt-controles">
        <fieldset className="mt-grupo">
          <legend>Tabla de R2</legend>
          <div className="mt-segmentado">
            <button type="button" aria-pressed={modo === "correcto"} onClick={() => reconfigurar(() => setModo("correcto"))}>Ruta correcta</button>
            <button type="button" aria-pressed={modo === "bucle"} onClick={() => reconfigurar(() => setModo("bucle"))}>Ruta mal configurada</button>
          </div>
        </fieldset>
        <fieldset className="mt-grupo">
          <legend>Time To Live</legend>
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
            <path d="M430,95 C400,20 280,20 250,95" className={`mt-retorno ${vueltas > 0 ? "mt-retorno-activo" : ""}`} markerEnd="url(#mt-flecha)" />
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
            {usarTtl ? "El número del paquete es su TTL: cada router lo decrementa" : "Sin TTL: nada en el paquete obliga a que la ejecución termine (∞)"}
          </text>
        </svg>

        <aside className="mt-panel-estado" aria-live="polite">
          <div className="mt-contadores">
            <div><span>Saltos</span><strong>{estado.paso}</strong></div>
            <div><span>Vueltas R1↔R2</span><strong>{vueltas}</strong></div>
            <div><span>TTL</span><strong>{estado.ttl ?? "—"}</strong></div>
          </div>
          <p className={`mt-veredicto mt-veredicto-${estado.resultado.toLowerCase()}`}>
            {terminado ? TEXTO_RESULTADO[estado.resultado] : activo && sinGarantia && estado.paso > 6
              ? "¿Terminará? El simulador no lo sabe: solo puede seguir esperando…"
              : TEXTO_RESULTADO.EN_CURSO}
          </p>
          {estado.resultado === "CICLO_DETECTADO" && (
            <p className="mt-nota">
              La configuración <code>{estado.nodo}</code> ya había aparecido en el paso {estado.repeticionDe}.
              Como el sistema es determinista y finito, repetirá ese tramo para siempre.
            </p>
          )}
          <ol className="mt-bitacora">
            {ultimos.map(s => (
              <li key={s.paso}>Paso {s.paso}: {s.desde} → {s.hacia}{s.ttl !== null ? ` (TTL ${s.ttl})` : ""}</li>
            ))}
          </ol>
          <div className="mt-acciones">
            <button type="button" className="hub-button hub-primary" disabled={terminado} onClick={() => setCorriendo(c => !c)}>
              {activo ? "Pausar" : estado.paso === 0 ? "Enviar paquete" : "Continuar"}
            </button>
            <button type="button" className="hub-button" disabled={terminado || activo} onClick={() => setEstado(e => avanzarBucle(e, modo, detectarCiclos))}>
              Un salto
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
          <h3>1 · El problema de la parada, en una red</h3>
          <p>
            Pregunta: <em>“dada una red y un paquete, ¿el paquete llega o queda circulando para siempre?”</em>.
            Si los routers ejecutan programas arbitrarios (redes programables, SDN), responderla para <strong>toda</strong> red
            equivale al problema de la parada, que Turing demostró <strong>indecidible</strong>.
          </p>
          <p>
            Esbozo por diagonalización: si existiera <code>DecideEntrega(red)</code>, armamos un router R* que se
            consulta a sí mismo y hace lo contrario de lo que el decisor predice. Si responde “entrega”, R* lo hace ciclar; si
            responde “cicla”, R* lo entrega. Contradicción: el decisor no puede existir.
          </p>
        </article>
        <article>
          <h3>2 · ¿Por qué acá sí lo detectamos?</h3>
          <p>
            Este modelo tiene <strong>finitas configuraciones</strong> (en qué nodo está el paquete y qué contiene). Si una se repite,
            por ser determinista el recorrido se repetirá igual para siempre (principio del palomar). Es lo mismo que pasa
            con los AFD del simulador: todo autómata finito termina y sus preguntas son decidibles.
          </p>
          <p>Una máquina de Turing tiene cinta ilimitada: no hay una cantidad finita de configuraciones que recorrer.</p>
        </article>
        <article>
          <h3>3 · El TTL vuelve decidible el problema</h3>
          <p>
            El TTL pone un reloj: cada salto lo baja en 1, así que ninguna ejecución supera TTL saltos.
            La pregunta pasa a ser <em>“¿llega en a lo sumo k pasos?”</em>, que sí es decidible: basta simular k pasos.
          </p>
          <p>
            El precio: con un TTL muy bajo se descartan rutas válidas. Probá “Ruta correcta” con TTL 2.
          </p>
        </article>
      </section>
    </div>
  );
}
