const numeros = new Intl.NumberFormat("es-AR", { useGrouping: true });
export const formatearCantidad = (valor: bigint): string => numeros.format(valor);
export const serviciosProyectados = [
  { nombre: "HTTPS", transporte: "TCP/443" },
  { nombre: "DNS", transporte: "UDP/53" },
  { nombre: "HTTP", transporte: "TCP/80" }
] as const;

// Una sola fuente para el valor proyectado y las operaciones que se explican en pantalla.
const pcsPorSubred = 255n;
export const prefijosComparacion = [24, 16] as const;
export type PrefijoComparacion = typeof prefijosComparacion[number];
export const cantidadesSubredes = [1, 50, 100] as const;
export type CantidadSubredes = typeof cantidadesSubredes[number];

function contarPCsConocidas(subredes: bigint) {
  const destinos = subredes * pcsPorSubred;
  return {
    destinos,
    cuentaDestinos: `${subredes} ${subredes === 1n ? "subred" : "subredes"} × ${pcsPorSubred} PCs por subred = ${formatearCantidad(destinos)} destinos.`
  };
}

function contarDirecciones(bits: number, prefijo: number) {
  const bitsLibres = bits - prefijo;
  const direcciones = 2n ** BigInt(bitsLibres);
  const exponente = String(bitsLibres).replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
  const cuenta = `${bits} − ${prefijo} = ${bitsLibres} bits libres. 2${exponente} = ${formatearCantidad(direcciones)} direcciones.`;
  return { direcciones, cuenta };
}

function contarPCsIPv4(prefijo: number) {
  const { direcciones, cuenta } = contarDirecciones(32, prefijo);
  const reservas = 3n;
  const destinos = direcciones - reservas;
  return {
    destinos,
    direccionesPorSubred: direcciones,
    cuentaDestinos: `${cuenta} ${formatearCantidad(direcciones)} − ${reservas} = ${formatearCantidad(destinos)} PCs.`,
    descripcion: "Se reserva una dirección para la red, otra para broadcast y otra para el gateway. Suponemos una PC por cada dirección restante."
  };
}

const ipv6Completa = contarDirecciones(128, 64);

export const escenariosEscala = [
  { id: "actual", etiqueta: "Topología actual · PC1 → PC2", destinos: 1n,
    cuentaDestinos: "PC1 → PC2: 1 destino.",
    descripcion: "PC1 es el origen. Los switches y el router están en el camino, pero no se comprueban como destinos." },
  { id: "ipv4-255", etiqueta: "IPv4 · 255 PCs en una subred /23", ...contarPCsConocidas(1n),
    descripcion: "Se cuentan solo las PCs de la lista. Una /23 permite conectar esas PCs y el gateway." },
  { id: "ipv4-10x255", etiqueta: "IPv4 · 10 subredes con 255 PCs", ...contarPCsConocidas(10n),
    descripcion: "Cada subred /23 aporta su propia lista de PCs. PC1 sigue siendo el único origen." },
  { id: "ipv4-8", etiqueta: "IPv4 · una /8 a capacidad", ...contarPCsIPv4(8) },
  { id: "ipv6-conocidas", etiqueta: "IPv6 /64 · 255 PCs conocidas", destinos: pcsPorSubred,
    cuentaDestinos: `${pcsPorSubred} PCs en la lista = ${pcsPorSubred} destinos.`,
    descripcion: "Solo se prueban esas PCs, sin revisar las direcciones que quedan fuera de la lista." },
  { id: "ipv6-64", etiqueta: "IPv6 /64 · todas las direcciones", destinos: ipv6Completa.direcciones,
    cuentaDestinos: ipv6Completa.cuenta,
    descripcion: "Se cuenta cada dirección posible, incluso si no tiene una PC asignada." }
] as const;

export type IdEscenarioEscala = typeof escenariosEscala[number]["id"];

function enteroPositivo(valor: number, nombre: string): bigint {
  if (!Number.isSafeInteger(valor) || valor <= 0) {
    throw new RangeError(nombre + " debe ser un entero positivo seguro.");
  }
  return BigInt(valor);
}

function calcularCarga(destinos: bigint, servicios: number, msPorPrueba: number) {
  const pruebas = destinos * enteroPositivo(servicios, "La cantidad de servicios");
  const milisegundos = pruebas * enteroPositivo(msPorPrueba, "El tiempo por prueba");
  return { destinos, pruebas, milisegundos };
}

/** PC1 verifica cada servicio en cada PC de las subredes de destino, sin enumerarlas. */
export function proyectarSubredes(prefijo: PrefijoComparacion, subredes: CantidadSubredes, servicios: number, msPorPrueba = 100) {
  if (!prefijosComparacion.includes(prefijo) || !cantidadesSubredes.includes(subredes)) {
    throw new RangeError("El prefijo o el número de subredes no pertenece a la comparación.");
  }
  const { destinos: pcsPorSubred, direccionesPorSubred } = contarPCsIPv4(prefijo);
  return { pcsPorSubred, direccionesPorSubred, ...calcularCarga(pcsPorSubred * BigInt(subredes), servicios, msPorPrueba) };
}

/** Proyección de la revisión completa, sin enumerar candidatos ni invocar al simulador. */
export function proyectarEscala(id: IdEscenarioEscala, servicios: number, msPorPrueba = 100) {
  const escenario = escenariosEscala.find(opcion => opcion.id === id);
  if (!escenario) throw new RangeError("Escenario de escala desconocido.");
  return calcularCarga(escenario.destinos, servicios, msPorPrueba);
}

const segundo = 1000n;
const minuto = 60n * segundo;
const hora = 60n * minuto;
const dia = 24n * hora;
const anio = 365n * dia + 6n * hora; // 365,25 días

/** Conversión exacta, sin redondear ni pasar por Number. */
export function formatearSegundos(ms: bigint): string {
  if (ms < 0n) throw new RangeError("La duración no puede ser negativa.");
  const fraccion = (ms % segundo).toString().padStart(3, "0").replace(/0+$/, "");
  return formatearCantidad(ms / segundo) + (fraccion ? "," + fraccion : "") + " s";
}

function unidadesAproximadas(ms: bigint, unidad: bigint, singular: string, plural: string): string {
  const decimas = (ms * 10n + unidad / 2n) / unidad;
  const decimal = decimas % 10n;
  const valor = formatearCantidad(decimas / 10n) + (decimal ? "," + decimal.toString() : "");
  return (ms * 10n === decimas * unidad ? "" : "≈ ") + valor + " " + (decimas === 10n ? singular : plural);
}

/** Conserva enteros exactos incluso al redondear la proyección de una /64 completa. */
export function formatearDuracion(ms: bigint): string {
  if (ms < 0n) throw new RangeError("La duración no puede ser negativa.");
  if (ms < segundo) return ms + " ms";
  if (ms < minuto) return formatearSegundos(ms);
  if (ms < dia) {
    const partes: string[] = [];
    if (ms >= hora) partes.push(ms / hora + " h");
    if (ms % hora >= minuto) partes.push((ms % hora) / minuto + " min");
    if (ms % minuto) partes.push(formatearSegundos(ms % minuto));
    return partes.join(" ");
  }
  const milMillonesDeAnios = anio * 1_000_000_000n;
  if (ms >= milMillonesDeAnios) return unidadesAproximadas(ms, milMillonesDeAnios, "mil millones de años", "mil millones de años");
  return ms < anio ? unidadesAproximadas(ms, dia, "día", "días") : unidadesAproximadas(ms, anio, "año", "años");
}
