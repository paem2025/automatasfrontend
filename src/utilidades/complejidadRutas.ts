// Comparación didáctica de dos algoritmos que buscan la ruta más corta entre el primer
// y el último router de una malla completa: Dijkstra (polinomial) y fuerza bruta (factorial).

export interface GrafoRouters {
  n: number;
  pesos: number[][];
}

export const MAX_VERTICES_ENUMERACION = 9;

// n cuenta todos los vértices, incluidos los extremos A y B.
function validarCantidad(n: number): void {
  if (!Number.isSafeInteger(n) || n < 2 || n > 1000) {
    throw new Error("La cantidad de vértices debe ser un entero entre 2 y 1000.");
  }
}

function validarGrafo(grafo: GrafoRouters, origen: number, destino: number): void {
  validarCantidad(grafo.n);
  const { n, pesos } = grafo;
  if (![origen, destino].every(v => Number.isInteger(v) && v >= 0 && v < n) || origen === destino) {
    throw new Error("Origen y destino deben ser vértices distintos del grafo.");
  }
  if (pesos.length !== n || pesos.some(fila => fila.length !== n)) {
    throw new Error("La matriz debe tener n filas y n columnas.");
  }
  // Un camino simple tiene como máximo n−1 enlaces. El cociente entero exacto
  // evita que incluso la suma de todos ellos salga del rango seguro de number.
  const pesoMaximo = Number(BigInt(Number.MAX_SAFE_INTEGER) / BigInt(n - 1));
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      const peso = pesos[u][v];
      if (!Number.isSafeInteger(peso) || peso < 0 || peso > pesoMaximo) {
        throw new Error(`Se requieren pesos enteros no negativos de hasta ${pesoMaximo} para mantener sumas exactas.`);
      }
      if ((u === v && peso !== 0) || peso !== pesos[v][u]) {
        throw new Error("El modelo requiere diagonal cero y enlaces simétricos.");
      }
    }
  }
}

/** Malla completa con pesos deterministas: enlaces entre routers lejanos son más caros. */
export function crearGrafoRouters(n: number, semilla = 7): GrafoRouters {
  validarCantidad(n);
  if (!Number.isSafeInteger(semilla)) throw new Error("La semilla debe ser un entero seguro.");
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

export interface MejoraDijkstra {
  destino: number;
  anterior: number;
  nueva: number;
}

export interface RondaDijkstra {
  vertice: number;
  distancia: number;
  /** Sólo relajaciones que mejoraron una distancia; no todos los enlaces inspeccionados. */
  mejoras: MejoraDijkstra[];
  operacionesAcumuladas: number;
}

export interface ResultadoDijkstra {
  distancia: number;
  camino: number[];
  /** Orden en que Dijkstra fija (cierra) cada router. */
  orden: number[];
  /** Datos registrados durante las rondas reales, para su reproducción posterior. */
  rondas: RondaDijkstra[];
  operaciones: number;
}

/**
 * Dijkstra por barridos completos, sin corte anticipado: n iteraciones ×
 * (n inspecciones de candidatos + n inspecciones de posibles enlaces) = 2n².
 * Sólo algunos enlaces inspeccionados se relajan; no contamos instrucciones de CPU.
 */
export function dijkstra(grafo: GrafoRouters, origen = 0, destino = grafo.n - 1): ResultadoDijkstra {
  validarGrafo(grafo, origen, destino);
  const { n, pesos } = grafo;
  const dist = Array<number>(n).fill(Infinity);
  const previo = Array<number>(n).fill(-1);
  const cerrado = Array<boolean>(n).fill(false);
  const orden: number[] = [];
  const rondas: RondaDijkstra[] = [];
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
    const mejoras: MejoraDijkstra[] = [];
    for (let v = 0; v < n; v++) {
      operaciones++;
      if (!cerrado[v] && v !== u && dist[u] + pesos[u][v] < dist[v]) {
        const nueva = dist[u] + pesos[u][v];
        mejoras.push({ destino: v, anterior: dist[v], nueva });
        dist[v] = nueva;
        previo[v] = u;
      }
    }
    rondas.push({ vertice: u, distancia: dist[u], mejoras, operacionesAcumuladas: operaciones });
  }

  const camino: number[] = [];
  for (let v = destino; v !== -1; v = previo[v]) camino.unshift(v);
  return { distancia: dist[destino], camino, orden, rondas, operaciones };
}

export interface CaminoEvaluado {
  camino: number[];
  costo: number;
}

/**
 * Genera caminos simples. Suma de nuevo todos los enlaces de cada camino completo.
 * El contador mide estas sumas; excluye enumeración, validación y gestión de memoria.
 */
export function* caminosSimples(grafo: GrafoRouters, origen = 0, destino = grafo.n - 1): Generator<CaminoEvaluado> {
  validarCantidad(grafo.n);
  if (grafo.n > MAX_VERTICES_ENUMERACION) {
    throw new Error(`La enumeración explícita admite hasta ${MAX_VERTICES_ENUMERACION} vértices; para más tamaños se usa la fórmula.`);
  }
  validarGrafo(grafo, origen, destino);
  const visitado = Array<boolean>(grafo.n).fill(false);
  const camino = [origen];
  visitado[origen] = true;

  function* explorar(u: number): Generator<CaminoEvaluado> {
    if (u === destino) {
      let costo = 0;
      for (let i = 1; i < camino.length; i++) costo += grafo.pesos[camino[i - 1]][camino[i]];
      yield { camino: [...camino], costo };
      return;
    }
    for (let v = 0; v < grafo.n; v++) {
      if (visitado[v]) continue;
      visitado[v] = true;
      camino.push(v);
      yield* explorar(v);
      camino.pop();
      visitado[v] = false;
    }
  }

  yield* explorar(origen);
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

export interface EvaluacionFuerzaBruta extends CaminoEvaluado {
  operacionesAcumuladas: number;
  mejor: CaminoEvaluado;
}

/** Traza para una reproducción didáctica: sin generador mutable dentro de setState. */
export function trazarFuerzaBruta(grafo: GrafoRouters): EvaluacionFuerzaBruta[] {
  const evaluaciones: EvaluacionFuerzaBruta[] = [];
  let mejor: CaminoEvaluado | null = null;
  let operaciones = 0;
  for (const evaluado of caminosSimples(grafo)) {
    operaciones += evaluado.camino.length - 1;
    if (!mejor || evaluado.costo < mejor.costo) mejor = evaluado;
    evaluaciones.push({ ...evaluado, operacionesAcumuladas: operaciones, mejor });
  }
  return evaluaciones;
}

/** Cuántos caminos completos se evaluaron con un presupuesto acumulado dado. */
export function contarEvaluacionesCompletas(traza: EvaluacionFuerzaBruta[], operaciones: number): number {
  if (!Number.isSafeInteger(operaciones) || operaciones < 0) {
    throw new Error("El presupuesto debe ser un entero no negativo y seguro.");
  }
  let inferior = 0;
  let superior = traza.length;
  while (inferior < superior) {
    const medio = Math.floor((inferior + superior) / 2);
    if (traza[medio].operacionesAcumuladas <= operaciones) inferior = medio + 1;
    else superior = medio;
  }
  return inferior;
}

/** Caminos simples entre dos routers fijos de una malla completa: Σ (n−2)!/(n−2−k)!. */
export function contarCaminosSimples(n: number): bigint {
  validarCantidad(n);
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
  validarCantidad(n);
  const intermedios = BigInt(n - 2);
  let total = 0n;
  let permutaciones = 1n;
  for (let k = 0n; k <= intermedios; k++) {
    if (k > 0n) permutaciones *= intermedios - k + 1n;
    total += permutaciones * (k + 1n);
  }
  return total;
}

export function operacionesDijkstra(n: number): bigint {
  validarCantidad(n);
  return 2n * BigInt(n) * BigInt(n);
}

const SUPERINDICES = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const numeros = new Intl.NumberFormat("es-AR");

export function formatearGrande(valor: bigint): string {
  if (valor < 0n) throw new Error("La cantidad no puede ser negativa.");
  const texto = valor.toString();
  if (texto.length <= 12) return numeros.format(valor);
  const exponente = texto.length - 1;
  const mantisa = `${texto[0]},${texto.slice(1, 3)}`;
  return `${mantisa} × 10${String(exponente).replace(/\d/g, d => SUPERINDICES[Number(d)])}`;
}

/** Tiempo suponiendo un millón de operaciones por segundo. */
export function formatearTiempoOperaciones(operaciones: bigint, operacionesPorSegundo = 1_000_000n): string {
  if (operaciones < 0n || operacionesPorSegundo <= 0n) throw new Error("Se requieren operaciones no negativas y una tasa positiva.");
  const microsegundos = (operaciones * 1_000_000n) / operacionesPorSegundo;
  if (microsegundos === 0n && operaciones > 0n) return "< 1 µs";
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
