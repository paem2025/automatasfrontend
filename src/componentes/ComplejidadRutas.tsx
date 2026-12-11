import { type ReactElement, useEffect, useMemo, useState } from "react";
import {
  contarEvaluacionesCompletas, contarCaminosSimples, crearGrafoRouters, dijkstra, formatearGrande,
  formatearTiempoOperaciones, MAX_VERTICES_ENUMERACION, operacionesDijkstra, operacionesFuerzaBruta, trazarFuerzaBruta
} from "../utilidades/complejidadRutas";
import "./modulosTeoria.css";

const ANCHO = 300;
const RADIO = 108;
const MULTIPLICADORES = [1, 10, 100, 1000];
const TAMANIOS_TABLA = [5, 10, 15, 20, 30, 50];

const nombreVertice = (v: number, n: number) => v === 0 ? "A" : v === n - 1 ? "B" : `R${v}`;
const mostrarDistancia = (distancia: number) => distancia === Infinity ? "∞" : String(distancia);

function duracionReproduccion(cuadros: number): string {
  const segundos = Math.ceil(cuadros * 0.16);
  return segundos < 60 ? `${segundos} s` : `${Math.floor(segundos / 60)} min ${segundos % 60} s`;
}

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
          <title>{`${nombreVertice(i, n)} – ${nombreVertice(j, n)}: costo ${pesos[i][j]}`}</title>
        </line>
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${ANCHO} 260`} className="mt-svg mt-svg-grafo" role="img" aria-label={`Malla completa de ${n} vértices, incluidos A y B`}>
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
  const [presupuestoAcumulado, setPresupuestoAcumulado] = useState(0);

  const grafo = useMemo(() => crearGrafoRouters(n), [n]);
  const resultadoDijkstra = useMemo(() => dijkstra(grafo), [grafo]);
  const trazaFuerza = useMemo(() => trazarFuerzaBruta(grafo), [grafo]);
  const totalCaminos = useMemo(() => contarCaminosSimples(n), [n]);
  const totalOpsFuerza = useMemo(() => operacionesFuerzaBruta(n), [n]);
  const opsPorNodo = 2 * n;
  const totalOperaciones = Number(totalOpsFuerza);
  const finReproduccion = Math.max(resultadoDijkstra.operaciones, totalOperaciones);
  const operacionesFuerzaHechas = Math.min(presupuestoAcumulado, totalOperaciones);
  const caminosHechos = contarEvaluacionesCompletas(trazaFuerza, operacionesFuerzaHechas);
  const ultimoCamino = trazaFuerza[caminosHechos - 1];
  const fuerzaTermino = caminosHechos === trazaFuerza.length;
  const terminado = presupuestoAcumulado >= finReproduccion;
  const activo = corriendo && !terminado;
  const cuadrosRestantes = Math.ceil((finReproduccion - presupuestoAcumulado) / (opsPorNodo * multiplicador));

  function reiniciar() {
    setCorriendo(false);
    setPresupuestoAcumulado(0);
  }

  // Se reproducen trazas precalculadas. El actualizador es puro y seguro con StrictMode.
  // Cambiar velocidad afecta sólo a los cuadros futuros, nunca al historial acumulado.
  useEffect(() => {
    if (!activo) return;
    const id = window.setInterval(() => {
      setPresupuestoAcumulado(previo => Math.min(previo + opsPorNodo * multiplicador, finReproduccion));
    }, 160);
    return () => window.clearInterval(id);
  }, [activo, multiplicador, opsPorNodo, finReproduccion]);

  const opsDijkstraHechas = Math.min(presupuestoAcumulado, resultadoDijkstra.operaciones);
  const nodosCerrados = Math.floor(opsDijkstraHechas / opsPorNodo);
  const dijkstraTermino = nodosCerrados >= n;
  const cerrados = new Set(resultadoDijkstra.orden.slice(0, nodosCerrados));
  const rondasReveladas = resultadoDijkstra.rondas.slice(0, nodosCerrados);
  const ultimaRonda = rondasReveladas.at(-1);
  const enlacesMejorados = new Set(ultimaRonda?.mejoras.map(mejora =>
    [ultimaRonda.vertice, mejora.destino].sort((a, b) => a - b).join("-")
  ));
  const caminoDijkstra = dijkstraTermino ? aristasDeCamino(resultadoDijkstra.camino) : new Set<string>();
  const porcentajeFuerza = Number((BigInt(operacionesFuerzaHechas) * 10000n) / totalOpsFuerza) / 100;
  const maxLogaritmo = Math.log10(Number(operacionesFuerzaBruta(TAMANIOS_TABLA.at(-1)!)));

  return (
    <div className="mt-modulo">
      <p className="mt-intro">
        Mismo problema, dos algoritmos: encontrar la ruta más barata de <strong>A</strong> a <strong>B</strong> en una malla
        completa con pesos enteros no negativos. <strong>n cuenta todos los vértices, incluidos A y B</strong>.
        No se modifica la topología del simulador: este es un ejemplo separado de algoritmos sobre grafos.
      </p>
      <p className="mt-intro">
        Reproducción didáctica de cálculos realizados localmente, <strong>no una carrera de tiempo real</strong>.
        Cada cuadro revela el mismo número de unidades contadas: inspecciones para Dijkstra y sumas de pesos para fuerza bruta.
        No son instrucciones de CPU equivalentes; se excluyen validación, enumeración, gestión de estructuras y dibujo.
      </p>

      <div className="mt-controles">
        <label className="mt-rango mt-grupo">
          Vértices totales (A y B incluidos): <strong>{n}</strong>
          <input aria-label="Vértices totales" type="range" min={4} max={MAX_VERTICES_ENUMERACION} value={n} onChange={e => { const valor = Number(e.target.value); setN(valor); reiniciar(); }} />
        </label>
        <label className="mt-rango mt-grupo">
          Unidades contadas por cuadro
          <select aria-label="Unidades contadas por cuadro" value={multiplicador} onChange={e => setMultiplicador(Number(e.target.value))}>
            {MULTIPLICADORES.map(m => <option key={m} value={m}>{formatearGrande(BigInt(m * opsPorNodo))}</option>)}
          </select>
        </label>
        <div className="mt-acciones">
          <button type="button" className="hub-button hub-primary" disabled={terminado} onClick={() => setCorriendo(c => !c)}>
            {terminado ? "Finalizado" : activo ? "Pausar" : presupuestoAcumulado === 0 ? "Iniciar comparación" : "Continuar"}
          </button>
          <button type="button" className="hub-button" disabled={terminado} onClick={() => { setCorriendo(false); setPresupuestoAcumulado(finReproduccion); }}>Mostrar resultado</button>
          <button type="button" className="hub-button" onClick={() => reiniciar()}>Reiniciar</button>
        </div>
      </div>
      <p className="mt-cifras" data-testid="tiempo-reproduccion">
        Reproducción restante a esta velocidad: aproximadamente {duracionReproduccion(cuadrosRestantes)}.
        {" "}«Mostrar resultado» salta la animación precalculada; no acelera ni mide el cálculo de CPU.
      </p>

      <div className="mt-carrera">
        <section className={`mt-carril ${dijkstraTermino ? "mt-carril-listo" : ""}`}>
          <header>
            <h3>Dijkstra</h3>
            <span className="mt-chip mt-chip-ok">O(n²) · polinomial</span>
          </header>
          <Grafo n={n} pesos={grafo.pesos} cerrados={cerrados} resaltado={dijkstraTermino ? new Set() : enlacesMejorados} mejor={caminoDijkstra} claseResaltado="mt-arista-relajada" />
          <div className="mt-barra" role="progressbar" aria-label="Progreso de Dijkstra" aria-valuemin={0} aria-valuemax={resultadoDijkstra.operaciones} aria-valuenow={opsDijkstraHechas}><div style={{ width: `${(opsDijkstraHechas / resultadoDijkstra.operaciones) * 100}%` }} /></div>
          <p className="mt-cifras" data-testid="cifras-dijkstra">
            {formatearGrande(BigInt(opsDijkstraHechas))} / {formatearGrande(BigInt(resultadoDijkstra.operaciones))} inspecciones ·
            {" "}vértices fijados: {nodosCerrados}/{n}
          </p>
          <p className="mt-veredicto mt-veredicto-entregado">
            {dijkstraTermino ? `¡Listo! Costo mínimo ${resultadoDijkstra.distancia}: ${resultadoDijkstra.camino.map(v => nombreVertice(v, n)).join(" → ")}` : "Fija el vértice pendiente con menor distancia; en esta versión realiza todos los barridos."}
          </p>
          <p className="mt-cifras" data-testid="ronda-dijkstra">
            {ultimaRonda
              ? `Ronda ${nodosCerrados}/${n}: fija ${nombreVertice(ultimaRonda.vertice, n)} con distancia ${ultimaRonda.distancia}; ${ultimaRonda.mejoras.length} mejoras de distancia.`
              : "A empieza con distancia 0; los demás vértices, con ∞. Aún no se revelaron rondas."}
          </p>
          <details className="mt-detalle-rondas">
            <summary>Ver rondas de Dijkstra ({rondasReveladas.length}/{n})</summary>
            <p>Registro del cálculo real, revelado por rondas. Cada ronda elige el pendiente de menor distancia y prueba sus enlaces; sólo se listan las mejoras. Las aristas azules muestran las mejoras de la última ronda, no la ruta final.</p>
            {rondasReveladas.length > 0 ? (
              <table className="mt-tabla mt-tabla-rondas">
                <caption>Rondas reveladas; distancia desde A y cambios de distancia tentativa.</caption>
                <thead><tr><th>Ronda</th><th>Fijado</th><th>Distancia</th><th>Mejoras (antes → después)</th></tr></thead>
                <tbody>
                  {rondasReveladas.map((ronda, indice) => (
                    <tr key={ronda.vertice}>
                      <td>{indice + 1}</td>
                      <td>{nombreVertice(ronda.vertice, n)}</td>
                      <td>{ronda.distancia}</td>
                      <td>{ronda.mejoras.length === 0 ? "Sin mejoras" : (
                        <ul>{ronda.mejoras.map(mejora => (
                          <li key={mejora.destino}>{nombreVertice(mejora.destino, n)}: {mostrarDistancia(mejora.anterior)} → {mejora.nueva}</li>
                        ))}</ul>
                      )}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p>Iniciá la comparación o mostrá el resultado para consultar las rondas.</p>}
          </details>
        </section>

        <section className={`mt-carril ${fuerzaTermino ? "mt-carril-listo" : ""}`}>
          <header>
            <h3>Fuerza bruta</h3>
            <span className="mt-chip mt-chip-error">Θ((n−1)!) · factorial</span>
          </header>
          <Grafo
            n={n}
            pesos={grafo.pesos}
            cerrados={new Set()}
            resaltado={fuerzaTermino ? new Set() : aristasDeCamino(ultimoCamino?.camino)}
            mejor={fuerzaTermino ? aristasDeCamino(ultimoCamino?.mejor.camino) : new Set()}
            claseResaltado="mt-arista-probando"
          />
          <div className="mt-barra mt-barra-lenta" role="progressbar" aria-label="Progreso de fuerza bruta" aria-valuemin={0} aria-valuemax={totalOperaciones} aria-valuenow={operacionesFuerzaHechas}><div style={{ width: `${porcentajeFuerza}%` }} /></div>
          <p className="mt-cifras" data-testid="cifras-fuerza-bruta">
            Caminos completos: {formatearGrande(BigInt(caminosHechos))} / {formatearGrande(totalCaminos)} ·
            {" "}{formatearGrande(BigInt(operacionesFuerzaHechas))} / {formatearGrande(totalOpsFuerza)} sumas · {porcentajeFuerza.toFixed(2)} % de sumas
          </p>
          <p className={`mt-veredicto ${fuerzaTermino ? "mt-veredicto-entregado" : "mt-veredicto-en_curso"}`}>
            {fuerzaTermino
              ? ultimoCamino.mejor.costo === resultadoDijkstra.distancia
                ? `Terminó: mismo costo ${ultimoCamino.mejor.costo}, tras ${formatearGrande(totalOpsFuerza)} sumas de pesos.`
                : "Inconsistencia: los costos mínimos difieren. Revisar los algoritmos."
              : dijkstraTermino
                ? `Dijkstra ya terminó. Para reproducir el resto faltan ${Math.ceil((totalOperaciones - operacionesFuerzaHechas) / (opsPorNodo * multiplicador))} cuadros a esta velocidad.`
                : `Mejor costo hasta ahora: ${ultimoCamino?.mejor.costo ?? "—"}`}
          </p>
        </section>
      </div>

      <div className="mt-tabla-contenedor" role="region" aria-label="Proyección del crecimiento de los algoritmos" tabIndex={0}>
      <table className="mt-tabla mt-tabla-crecimiento">
        <caption>Proyección matemática: tasa hipotética de 1 millón de unidades contadas por segundo. No son tiempos medidos.</caption>
        <thead>
          <tr><th>Vértices n</th><th>Dijkstra: inspecciones (2n²)</th><th>Fuerza bruta: sumas de pesos</th><th>Tiempo hipotético de fuerza bruta (aprox.)</th></tr>
        </thead>
        <tbody>
          {TAMANIOS_TABLA.map(tam => {
            const fb = operacionesFuerzaBruta(tam);
            return (
              <tr key={tam}>
                <td>{tam}</td>
                <td>{formatearGrande(operacionesDijkstra(tam))} <small>({formatearTiempoOperaciones(operacionesDijkstra(tam))})</small></td>
                <td>
                  <div className="mt-escala-log" title="Longitud proporcional a log₁₀ de las sumas, no a la cantidad de sumas">
                    <div style={{ width: `${(Math.log10(Number(fb)) / maxLogaritmo) * 100}%` }} />
                  </div>
                  <span title={`${fb} sumas exactas`}>{formatearGrande(fb)}</span>
                </td>
                <td>{formatearTiempoOperaciones(fb)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <p className="mt-cifras">Barras en escala logarítmica. Notación científica aproximada; el cálculo usa enteros exactos. La tasa supuesta no representa la velocidad real de estos algoritmos.</p>

      <section className="mt-teoria">
        <article>
          <h3>Polinomial vs. factorial</h3>
          <p>
            Dijkstra realiza n rondas de dos barridos de n: <strong>2n² inspecciones</strong>, crecimiento cuadrático.
            Fuerza bruta suma los pesos de cada camino simple posible: <strong>crecimiento factorial</strong>, más rápido que cⁿ para cualquier constante c &gt; 1.
            Con 20 vértices son aproximadamente <strong>{formatearGrande(contarCaminosSimples(20))} caminos</strong> y
            {" "}<strong>{formatearGrande(operacionesFuerzaBruta(20))} sumas</strong>: no son la misma cuenta.
          </p>
          <details>
            <summary>Ver las cuentas y sus supuestos</summary>
            <p>Con origen y destino fijos hay n−2 vértices intermedios posibles. Un camino simple no repite vértices; puede usar desde cero hasta n−2 intermedios.</p>
            <p>P(n−2,k) = (n−2)! / (n−2−k)!. Es la cantidad de maneras de elegir y ordenar k intermedios.</p>
            <p>Caminos = Σ desde k=0 hasta n−2 de P(n−2,k), de orden Θ((n−2)!).</p>
            <p>Sumas = Σ desde k=0 hasta n−2 de P(n−2,k)·(k+1), de orden Θ((n−1)!). Cada camino con k intermedios tiene k+1 enlaces.</p>
            <p>Para n=7: {String(contarCaminosSimples(7))} caminos, {String(operacionesFuerzaBruta(7))} sumas y {String(operacionesDijkstra(7))} inspecciones de Dijkstra. Se evalúan todos los caminos, sin poda.</p>
            <p>El conteo abstrae costos de representación y aritmética; los pesos son enteros no negativos y sus sumas se mantienen exactas. No mide tiempo total de JavaScript ni incluye registrar la traza. La versión de Dijkstra continúa hasta fijar todos los vértices, aunque B ya haya sido alcanzado.</p>
          </details>
        </article>
        <article>
          <h3>¿Y el tamaño de IPv6?</h3>
          <p>
            Esta cuenta depende de <strong>vértices y enlaces</strong>, no de cuántas direcciones IPv6 podrían existir.
            Enumerar un espacio de h bits exige recorrer 2ʰ direcciones: es otro problema, lineal en la cantidad de direcciones y exponencial en h.
          </p>
        </article>
        <article>
          <h3>El problema no es el viajante</h3>
          <p>
            Aquí buscamos el camino de menor costo de A a B; no hace falta visitar todos los vértices.
            Su versión de decisión («¿existe una ruta con costo ≤ K?») está en <strong>P</strong>.
            Elegir un algoritmo factorial no vuelve difícil al problema: Dijkstra lo resuelve en tiempo polinómico.
          </p>
          <p>
            Pedir una gira mínima que visite todos los vértices y vuelva al origen sería el viajante, un problema distinto:
            su optimización es NP-difícil y su versión de decisión es NP-completa. No se conoce un algoritmo polinómico general;
            eso no demuestra que sea imposible encontrarlo.
          </p>
        </article>
      </section>
    </div>
  );
}
