// Comparación didáctica de dos algoritmos que buscan la ruta más corta entre el primer
// y el último router de una malla completa: Dijkstra (polinomial) y fuerza bruta (factorial).

export interface GrafoRouters {
  n: number;
  pesos: number[][];
}

/** Malla completa con pesos deterministas: enlaces entre routers lejanos son más caros. */
export function crearGrafoRouters(n: number, semilla = 7): GrafoRouters {
  let s = semilla >>> 0;
  const azar = () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 16) % 5;
  };
  const pesos = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const peso = (j - i) * (j - i) + 1 + azar();
      pesos[i][j] = peso;
      pesos[j][i] = peso;
    }
  }
  return { n, pesos };
}

export interface ResultadoDijkstra {
  distancia: number;
  camino: number[];
  /** Orden en que Dijkstra fija (cierra) cada router. */
  orden: number[];
  operaciones: number;
}

/** Dijkstra con arreglo: n iteraciones × (n para buscar el mínimo + n relajaciones) = 2n² operaciones. */
export function dijkstra(grafo: GrafoRouters, origen = 0, destino = grafo.n - 1): ResultadoDijkstra {
  const { n, pesos } = grafo;
  const dist = Array<number>(n).fill(Infinity);
  const previo = Array<number>(n).fill(-1);
  const cerrado = Array<boolean>(n).fill(false);
  const orden: number[] = [];
  let operaciones = 0;
  dist[origen] = 0;

  for (let iteracion = 0; iteracion < n; iteracion++) {
    let u = -1;
    for (let v = 0; v < n; v++) {
      operaciones++;
      if (!cerrado[v] && (u === -1 || dist[v] < dist[u])) u = v;
    }
    cerrado[u] = true;
    orden.push(u);
    for (let v = 0; v < n; v++) {
      operaciones++;
      if (!cerrado[v] && v !== u && dist[u] + pesos[u][v] < dist[v]) {
        dist[v] = dist[u] + pesos[u][v];
        previo[v] = u;
      }
    }
  }

  const camino: number[] = [];
  for (let v = destino; v !== -1; v = previo[v]) camino.unshift(v);
  return { distancia: dist[destino], camino, orden, operaciones };
}

export interface CaminoEvaluado {
  camino: number[];
  costo: number;
}

/** Genera todos los caminos simples origen → destino (búsqueda en profundidad). */
export function* caminosSimples(grafo: GrafoRouters, origen = 0, destino = grafo.n - 1): Generator<CaminoEvaluado> {
  const visitado = Array<boolean>(grafo.n).fill(false);
  const camino = [origen];
  visitado[origen] = true;

  function* explorar(u: number, costo: number): Generator<CaminoEvaluado> {
    if (u === destino) {
      yield { camino: [...camino], costo };
      return;
    }
    for (let v = 0; v < grafo.n; v++) {
      if (visitado[v]) continue;
      visitado[v] = true;
      camino.push(v);
      yield* explorar(v, costo + grafo.pesos[u][v]);
      camino.pop();
      visitado[v] = false;
    }
  }

  yield* explorar(origen, 0);
}

export function fuerzaBruta(grafo: GrafoRouters) {
  let mejor: CaminoEvaluado | null = null;
  let caminos = 0;
  let operaciones = 0;
  for (const evaluado of caminosSimples(grafo)) {
    caminos++;
    operaciones += evaluado.camino.length - 1;
    if (!mejor || evaluado.costo < mejor.costo) mejor = evaluado;
  }
  return { mejor: mejor!, caminos, operaciones };
}

/** Caminos simples entre dos routers fijos de una malla completa: Σ (n−2)!/(n−2−k)!. */
export function contarCaminosSimples(n: number): bigint {
  const intermedios = BigInt(n - 2);
  let total = 0n;
  let permutaciones = 1n;
  for (let k = 0n; k <= intermedios; k++) {
    if (k > 0n) permutaciones *= intermedios - k + 1n;
    total += permutaciones;
  }
  return total;
}

/** Enlaces sumados al evaluar todos los caminos: Σ (n−2)!/(n−2−k)! · (k+1). */
export function operacionesFuerzaBruta(n: number): bigint {
  const intermedios = BigInt(n - 2);
  let total = 0n;
  let permutaciones = 1n;
  for (let k = 0n; k <= intermedios; k++) {
    if (k > 0n) permutaciones *= intermedios - k + 1n;
    total += permutaciones * (k + 1n);
  }
  return total;
}

export const operacionesDijkstra = (n: number): bigint => 2n * BigInt(n) * BigInt(n);

const SUPERINDICES = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const numeros = new Intl.NumberFormat("es-AR");

export function formatearGrande(valor: bigint): string {
  const texto = valor.toString();
  if (texto.length <= 12) return numeros.format(valor);
  const exponente = texto.length - 1;
  const mantisa = `${texto[0]},${texto.slice(1, 3)}`;
  return `${mantisa} × 10${String(exponente).replace(/\d/g, d => SUPERINDICES[Number(d)])}`;
}

/** Tiempo suponiendo un millón de operaciones por segundo. */
export function formatearTiempoOperaciones(operaciones: bigint, operacionesPorSegundo = 1_000_000n): string {
  const microsegundos = (operaciones * 1_000_000n) / operacionesPorSegundo;
  if (microsegundos < 1_000n) return `${microsegundos} µs`;
  if (microsegundos < 1_000_000n) return `${numeros.format(Number(microsegundos) / 1000)} ms`;
  const segundos = microsegundos / 1_000_000n;
  if (segundos < 60n) return `${segundos} s`;
  if (segundos < 3_600n) return `${segundos / 60n} min`;
  if (segundos < 86_400n) return `${segundos / 3_600n} h`;
  const dias = segundos / 86_400n;
  if (dias < 365n) return `${dias} días`;
  const anios = dias / 365n;
  const edadUniverso = 13_800_000_000n;
  if (anios >= edadUniverso) return `${formatearGrande(anios / edadUniverso)} × la edad del universo`;
  return `${formatearGrande(anios)} años`;
}
