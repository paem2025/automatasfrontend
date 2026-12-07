import type { ConfiguracionPc, SolicitudSimulacion } from "../tipos/simulacion";
import type { DestinoVerificacion } from "../utilidades/verificarDestinos";

export type EjemploDestinos = "actual" | "disponibles" | "red" | "protocolo";

function aNumero(ip: string): number | undefined {
  const partes = ip.split(".");
  if (partes.length !== 4 || partes.some(p => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return;
  return partes.reduce((n, p) => n * 256 + Number(p), 0);
}

function aIp(n: number) {
  return [24, 16, 8, 0].map(bits => (n >>> bits) & 255).join(".");
}

// Solo propone una IP para el formulario. Las decisiones de red y de protocolo
// se toman con la simulación existente, nunca con este generador de ejemplos.
function siguienteIp(base: SolicitudSimulacion, destinos: DestinoVerificacion[]): string {
  const interfaz = aNumero(base.router.eth1.ip);
  const mascara = aNumero(base.router.eth1.mask);
  if (interfaz === undefined || mascara === undefined) return "";
  const red = (interfaz & mascara) >>> 0;
  const capacidad = ((~mascara) >>> 0) - 1;
  if (capacidad < 1) return "";
  const actual = aNumero(base.pc2.ip);
  const inicio = actual !== undefined && actual > red && actual <= red + capacidad ? actual - red : 1;
  const ocupadas = new Set([base.pc1.ip, base.router.eth0.ip, base.router.eth1.ip, ...destinos.map(d => d.pc2.ip)]);
  for (let i = 0; i < Math.min(capacidad, ocupadas.size + 1); i++) {
    const candidata = aIp(red + 1 + ((inicio - 1 + i) % capacidad));
    if (!ocupadas.has(candidata)) return candidata;
  }
  return "";
}

export function nuevoDestino(base: SolicitudSimulacion, destinos: DestinoVerificacion[]): DestinoVerificacion {
  let posicion = 0;
  let nombre: string;
  do {
    nombre = "PC-" + (posicion < 26 ? String.fromCharCode(65 + posicion) : String(posicion + 1));
    posicion++;
  } while (destinos.some(d => d.nombre === nombre));
  const pc2: ConfiguracionPc = { ip: siguienteIp(base, destinos), mask: base.router.eth1.mask, gateway: base.router.eth1.ip };
  return { nombre, pc2, estadoServicio: "AVAILABLE" };
}

export function crearDestinosDeEjemplo(base: SolicitudSimulacion, ejemplo: EjemploDestinos): DestinoVerificacion[] {
  const destinos: DestinoVerificacion[] = [];
  for (let i = 0; i < 3; i++) {
    const d = nuevoDestino(base, destinos);
    if (i === 0 && ejemplo === "actual") {
      d.pc2 = { ...base.pc2 };
      d.estadoServicio = base.packet.destinationService;
    } else if (!d.pc2.ip && i > 0) break;
    if (i === 1 && ejemplo === "red") d.pc2.gateway = d.pc2.ip;
    if (i === 1 && ejemplo === "protocolo") {
      if (base.packet.transport === "TCP") d.estadoServicio = "TCP_PORT_CLOSED";
      if (base.packet.transport === "ICMP") d.estadoServicio = "ICMP_TIMEOUT";
    }
    destinos.push(d);
  }
  return destinos;
}
