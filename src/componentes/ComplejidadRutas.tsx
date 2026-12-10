import { type ReactElement, useEffect, useMemo, useRef, useState } from "react";
import {
  caminosSimples, contarCaminosSimples, crearGrafoRouters, dijkstra, formatearGrande,
  formatearTiempoOperaciones, operacionesDijkstra, operacionesFuerzaBruta, type CaminoEvaluado
} from "../utilidades/complejidadRutas";
import "./modulosTeoria.css";

const ANCHO = 300;
const RADIO = 108;
const MULTIPLICADORES = [1, 10, 100, 1000];
const TAMANIOS_TABLA = [5, 10, 15, 20, 30, 50];

interface ProgresoFuerzaBruta {
  caminos: number;
  operaciones: number;
  actual: number[] | null;
  mejor: CaminoEvaluado | null;
  terminado: boolean;
}

const progresoInicial: ProgresoFuerzaBruta = { caminos: 0, operaciones: 0, actual: null, mejor: null, terminado: false };

function posiciones(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const angulo = Math.PI + (2 * Math.PI * i) / n;
    return { x: ANCHO / 2 + RADIO * Math.cos(angulo), y: 130 + RADIO * Math.sin(angulo) };
  });
}

function aristasDeCamino(camino: number[] | null | undefined): Set<string> {
  const set = new Set<string>();
  if (!camino) return set;
  for (let i = 1; i < camino.length; i++) {
    const [a, b] = [camino[i - 1], camino[i]].sort((x, y) => x - y);
    set.add(`${a}-${b}`);
  }
  return set;
}

function Grafo({ n, pesos, cerrados, resaltado, mejor, claseResaltado }: {
  n: number;
  pesos: number[][];
  cerrados: Set<number>;
  resaltado: Set<string>;
  mejor: Set<string>;
  claseResaltado: string;
}) {
  const pos = useMemo(() => posiciones(n), [n]);
  const aristas: ReactElement[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const clave = `${i}-${j}`;
      const clase = mejor.has(clave) ? "mt-arista-mejor" : resaltado.has(clave) ? claseResaltado : "";
      aristas.push(
        <line key={clave} x1={pos[i].x} y1={pos[i].y} x2={pos[j].x} y2={pos[j].y} className={`mt-arista ${clase}`}>
          <title>{`R${i} – R${j}: costo ${pesos[i][j]}`}</title>
        </line>
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${ANCHO} 260`} className="mt-svg mt-svg-grafo">
      {aristas}
      {pos.map((p, i) => (
        <g key={i} className={`mt-vertice ${cerrados.has(i) ? "mt-vertice-cerrado" : ""} ${i === 0 || i === n - 1 ? "mt-vertice-extremo" : ""}`}>
          <circle cx={p.x} cy={p.y} r={15} />
          <text x={p.x} y={p.y + 4} textAnchor="middle">{i === 0 ? "A" : i === n - 1 ? "B" : `R${i}`}</text>
        </g>
      ))}
    </svg>
  );
}

export default function ComplejidadRutas() {
  const [n, setN] = useState(7);
  const [multiplicador, setMultiplicador] = useState(1);
  const [corriendo, setCorriendo] = useState(false);
  const [tick, setTick] = useState(0);
  const [fuerza, setFuerza] = useState<ProgresoFuerzaBruta>(progresoInicial);
  const generador = useRef<Generator<CaminoEvaluado> | null>(null);

  const grafo = useMemo(() => crearGrafoRouters(n), [n]);
  const resultadoDijkstra = useMemo(() => dijkstra(grafo), [grafo]);
  const totalCaminos = useMemo(() => contarCaminosSimples(n), [n]);
  const totalOpsFuerza = useMemo(() => operacionesFuerzaBruta(n), [n]);
  const opsPorNodo = 2 * n;

  const activo = corriendo && !fuerza.terminado;

  function reiniciar(nuevoN = n) {
    setCorriendo(false);
    setTick(0);
    setFuerza(progresoInicial);
    generador.current = caminosSimples(crearGrafoRouters(nuevoN));
  }

  // Cada tick, ambos algoritmos reciben el MISMO presupuesto de operaciones: 2n × velocidad.
  useEffect(() => {
    if (!activo) return;
    if (!generador.current) generador.current = caminosSimples(grafo);
    const id = window.setInterval(() => {
      setTick(t => t + 1);
      setFuerza(previo => {
        if (previo.terminado || !generador.current) return previo;
        let { caminos, operaciones, actual, mejor } = previo;
        const presupuesto = operaciones + opsPorNodo * multiplicador;
        while (operaciones < presupuesto) {
          const siguiente = generador.current.next();
          if (siguiente.done) return { caminos, operaciones, actual, mejor, terminado: true };
          caminos++;
          operaciones += siguiente.value.camino.length - 1;
          actual = siguiente.value.camino;
          if (!mejor || siguiente.value.costo < mejor.costo) mejor = siguiente.value;
        }
        return { caminos, operaciones, actual, mejor, terminado: false };
      });
    }, 160);
    return () => window.clearInterval(id);
  }, [activo, grafo, multiplicador, opsPorNodo]);

  const opsDijkstraHechas = Math.min(tick * multiplicador * opsPorNodo, resultadoDijkstra.operaciones);
  const nodosCerrados = Math.floor(opsDijkstraHechas / opsPorNodo);
  const dijkstraTermino = nodosCerrados >= n;
  const cerrados = new Set(resultadoDijkstra.orden.slice(0, nodosCerrados));
  const caminoDijkstra = dijkstraTermino ? aristasDeCamino(resultadoDijkstra.camino) : new Set<string>();
  const porcentajeFuerza = Number((BigInt(fuerza.operaciones) * 10000n) / totalOpsFuerza) / 100;
  const maxDigitos = operacionesFuerzaBruta(TAMANIOS_TABLA.at(-1)!).toString().length;

  return (
    <div className="mt-modulo">
      <p className="mt-intro">
        Mismo problema, dos algoritmos: encontrar la ruta más barata de <strong>A</strong> a <strong>B</strong> en una malla
        donde todos los routers están conectados entre sí. Los dos reciben el <strong>mismo presupuesto de operaciones</strong> por
        cuadro de animación.
      </p>

      <div className="mt-controles">
        <label className="mt-rango mt-grupo">
          Routers en la malla: <strong>{n}</strong>
          <input type="range" min={4} max={9} value={n} onChange={e => { const valor = Number(e.target.value); setN(valor); reiniciar(valor); }} />
        </label>
        <label className="mt-rango mt-grupo">
          Operaciones por cuadro
          <select value={multiplicador} onChange={e => setMultiplicador(Number(e.target.value))}>
            {MULTIPLICADORES.map(m => <option key={m} value={m}>{formatearGrande(BigInt(m * opsPorNodo))}</option>)}
          </select>
        </label>
        <div className="mt-acciones">
          <button type="button" className="hub-button hub-primary" disabled={fuerza.terminado} onClick={() => setCorriendo(c => !c)}>
            {activo ? "Pausar" : tick === 0 ? "Iniciar carrera" : "Continuar"}
          </button>
          <button type="button" className="hub-button" onClick={() => reiniciar()}>Reiniciar</button>
        </div>
      </div>

      <div className="mt-carrera">
        <section className={`mt-carril ${dijkstraTermino ? "mt-carril-listo" : ""}`}>
          <header>
            <h3>Dijkstra</h3>
            <span className="mt-chip mt-chip-ok">O(n²) · polinomial</span>
          </header>
          <Grafo n={n} pesos={grafo.pesos} cerrados={cerrados} resaltado={new Set()} mejor={caminoDijkstra} claseResaltado="" />
          <div className="mt-barra"><div style={{ width: `${(opsDijkstraHechas / resultadoDijkstra.operaciones) * 100}%` }} /></div>
          <p className="mt-cifras">
            {formatearGrande(BigInt(opsDijkstraHechas))} / {formatearGrande(BigInt(resultadoDijkstra.operaciones))} operaciones ·
            {" "}routers fijados: {nodosCerrados}/{n}
          </p>
          <p className="mt-veredicto mt-veredicto-entregado">
            {dijkstraTermino ? `¡Listo! Costo mínimo ${resultadoDijkstra.distancia}: ${resultadoDijkstra.camino.map(v => v === 0 ? "A" : v === n - 1 ? "B" : `R${v}`).join(" → ")}` : "Fija en cada paso el router más cercano y no lo vuelve a revisar."}
          </p>
        </section>

        <section className={`mt-carril ${fuerza.terminado ? "mt-carril-listo" : ""}`}>
          <header>
            <h3>Fuerza bruta</h3>
            <span className="mt-chip mt-chip-error">O(n!) · exponencial</span>
          </header>
          <Grafo
            n={n}
            pesos={grafo.pesos}
            cerrados={new Set()}
            resaltado={fuerza.terminado ? new Set() : aristasDeCamino(fuerza.actual)}
            mejor={fuerza.terminado ? aristasDeCamino(fuerza.mejor?.camino) : new Set()}
            claseResaltado="mt-arista-probando"
          />
          <div className="mt-barra mt-barra-lenta"><div style={{ width: `${porcentajeFuerza}%` }} /></div>
          <p className="mt-cifras">
            Caminos probados: {formatearGrande(BigInt(fuerza.caminos))} / {formatearGrande(totalCaminos)} · {porcentajeFuerza.toFixed(2)} %
          </p>
          <p className={`mt-veredicto ${fuerza.terminado ? "mt-veredicto-entregado" : "mt-veredicto-en_curso"}`}>
            {fuerza.terminado
              ? `Terminó: mismo costo ${fuerza.mejor?.costo}, pero tras ${formatearGrande(BigInt(fuerza.operaciones))} operaciones.`
              : dijkstraTermino
                ? `Dijkstra ya terminó. A este ritmo faltan ≈ ${Math.ceil(Number(totalOpsFuerza - BigInt(fuerza.operaciones)) / (opsPorNodo * multiplicador))} cuadros.`
                : `Mejor costo hasta ahora: ${fuerza.mejor?.costo ?? "—"}`}
          </p>
        </section>
      </div>

      <table className="mt-tabla mt-tabla-crecimiento">
        <caption>¿Qué pasa si la red crece? (suponiendo 1 millón de operaciones por segundo)</caption>
        <thead>
          <tr><th>Routers</th><th>Dijkstra (2n²)</th><th>Fuerza bruta (caminos × enlaces)</th><th>Tiempo de fuerza bruta</th></tr>
        </thead>
        <tbody>
          {TAMANIOS_TABLA.map(tam => {
            const fb = operacionesFuerzaBruta(tam);
            return (
              <tr key={tam}>
                <td>{tam}</td>
                <td>{formatearGrande(operacionesDijkstra(tam))} <small>({formatearTiempoOperaciones(operacionesDijkstra(tam))})</small></td>
                <td>
                  <div className="mt-escala-log" title="Escala logarítmica">
                    <div style={{ width: `${(fb.toString().length / maxDigitos) * 100}%` }} />
                  </div>
                  {formatearGrande(fb)}
                </td>
                <td>{formatearTiempoOperaciones(fb)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <section className="mt-teoria">
        <article>
          <h3>Polinomial vs. exponencial</h3>
          <p>
            Dijkstra hace n iteraciones de costo n: <strong>O(n²)</strong> (con montículo, O((V+E)·log V)). Pertenece a la clase
            <strong> P</strong>. Probar todos los caminos simples crece como <strong>(n−2)!</strong>: con 20 routers ya son
            ≈ 1,7 × 10¹⁶ operaciones. Las dos respuestas son idénticas; lo que cambia es si son <em>tratables</em>.
          </p>
        </article>
        <article>
          <h3>¿Y el tamaño de IPv6?</h3>
          <p>
            Un router no recorre direcciones: decide por <strong>prefijos</strong> (coincidencia más larga). Su costo depende de los
            saltos y de la tabla, no de las 2¹²⁸ direcciones. Lo exponencial aparece si uno quiere <em>enumerar</em> el espacio,
            como muestra “¿Qué pasa si crece la red?”.
          </p>
        </article>
        <article>
          <h3>Cuando no se conoce atajo</h3>
          <p>
            Si en vez de la ruta más corta pidiéramos una que pase por <strong>todos</strong> los routers una vez (camino hamiltoniano
            / viajante), no se conoce algoritmo polinomial: es <strong>NP-completo</strong>. Verificar una solución es fácil;
            encontrarla, por lo que se sabe, no (P vs NP).
          </p>
        </article>
      </section>
    </div>
  );
}
