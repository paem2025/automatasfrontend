// Todos los destinos están del otro lado de PC1. En los escenarios IPv4
// «a capacidad» reservamos red, broadcast y una IP para la puerta de enlace.
const capacidadPCsIPv4 = (prefijo: number) => 2n ** BigInt(32 - prefijo) - 3n;

export const escenariosEscala = [
  { id: "actual", etiqueta: "Topología actual · PC1 → PC2", destinos: 1n,
    descripcion: "Un único destino conocido: PC2." },
  { id: "ipv4-255", etiqueta: "IPv4 · 255 PCs en una subred /23", destinos: 255n,
    descripcion: "255 PCs conocidas. Se usa una /23 para que entren todas y su puerta de enlace." },
  { id: "ipv4-10x255", etiqueta: "IPv4 · 10 subredes con 255 PCs", destinos: 10n * 255n,
    descripcion: "10 subredes /23 distintas con 255 PCs conocidas en cada una. El origen sigue siendo solo PC1." },
  { id: "ipv4-16", etiqueta: "IPv4 · una /16 a capacidad", destinos: capacidadPCsIPv4(16),
    descripcion: "Se supone que toda dirección de la subred destino, excepto red, broadcast y puerta de enlace, corresponde a una PC." },
  { id: "ipv4-8", etiqueta: "IPv4 · una /8 a capacidad", destinos: capacidadPCsIPv4(8),
    descripcion: "Se aplica el mismo supuesto de ocupación completa: se reservan solo red, broadcast y puerta de enlace." },
  { id: "ipv6-conocidas", etiqueta: "IPv6 /64 · 255 PCs conocidas", destinos: 255n,
    descripcion: "Solo se comprueban las 255 PCs del listado. El tamaño del prefijo no alarga la lista." },
  { id: "ipv6-64", etiqueta: "IPv6 /64 · todas las direcciones", destinos: 2n ** 64n,
    descripcion: "64 bits disponibles: 2⁶⁴ direcciones candidatas. No implica que haya una PC o un servicio en cada una." }
] as const;

export type IdEscenarioEscala = typeof escenariosEscala[number]["id"];

function enteroPositivo(valor: number, nombre: string): bigint {
  if (!Number.isSafeInteger(valor) || valor <= 0) {
    throw new RangeError(nombre + " debe ser un entero positivo seguro.");
  }
  return BigInt(valor);
}

/** Proyección de la revisión completa, sin enumerar candidatos ni invocar al simulador. */
export function proyectarEscala(id: IdEscenarioEscala, servicios: number, msPorPrueba = 100) {
  const escenario = escenariosEscala.find(opcion => opcion.id === id);
  if (!escenario) throw new RangeError("Escenario de escala desconocido.");
  const { destinos } = escenario;
  const pruebas = destinos * enteroPositivo(servicios, "La cantidad de servicios");
  const milisegundos = pruebas * enteroPositivo(msPorPrueba, "El tiempo por prueba");
  return { destinos, pruebas, milisegundos };
}

const numeros = new Intl.NumberFormat("es-AR", { useGrouping: true });
export const formatearCantidad = (valor: bigint): string => numeros.format(valor);

const segundo = 1000n;
const minuto = 60n * segundo;
const hora = 60n * minuto;
const dia = 24n * hora;
const anio = 365n * dia + 6n * hora; // 365,25 días

function segundosConFraccion(ms: bigint): string {
  const fraccion = (ms % segundo).toString().padStart(3, "0").replace(/0+$/, "");
  return (ms / segundo).toString() + (fraccion ? "," + fraccion : "") + " s";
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
  if (ms < minuto) return segundosConFraccion(ms);
  if (ms < dia) {
    const partes: string[] = [];
    if (ms >= hora) partes.push(ms / hora + " h");
    if (ms % hora >= minuto) partes.push((ms % hora) / minuto + " min");
    if (ms % minuto) partes.push(segundosConFraccion(ms % minuto));
    return partes.join(" ");
  }
  return ms < anio ? unidadesAproximadas(ms, dia, "día", "días") : unidadesAproximadas(ms, anio, "año", "años");
}
