import { SolicitudSimulacion } from "../tipos/simulacion";

export function esConfiguracionPersistida(value: unknown): value is SolicitudSimulacion {
  const config = comoRegistro(value);
  if (!config) return false;

  return (
    esPc(config.pc1) &&
    esPc(config.pc2) &&
    esRouter(config.router) &&
    esPaquete(config.packet)
  );
}

function esIpv4Completa(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const octetos = value.split(".");
  return (
    octetos.length === 4 &&
    octetos.every((octeto) => /^\d{1,3}$/.test(octeto) && Number(octeto) <= 255)
  );
}

function esPc(value: unknown) {
  const pc = comoRegistro(value);
  return Boolean(
    pc &&
      esIpv4Completa(pc.ip) &&
      esIpv4Completa(pc.mask) &&
      esIpv4Completa(pc.gateway)
  );
}

function esRouter(value: unknown) {
  const router = comoRegistro(value);
  return Boolean(router && esInterfaz(router.eth0) && esInterfaz(router.eth1));
}

function esInterfaz(value: unknown) {
  const interfaz = comoRegistro(value);
  return Boolean(interfaz && esIpv4Completa(interfaz.ip) && esIpv4Completa(interfaz.mask));
}

function esPaquete(value: unknown) {
  const paquete = comoRegistro(value);
  if (!paquete || typeof paquete.destinationPort !== "string") return false;

  if (paquete.transport === "ICMP") {
    return (
      paquete.destinationPort === "" &&
      (paquete.destinationService === "AVAILABLE" || paquete.destinationService === "ICMP_TIMEOUT")
    );
  }

  const puerto = Number(paquete.destinationPort);
  const puertoValido = /^\d+$/.test(paquete.destinationPort) && puerto >= 1 && puerto <= 65535;
  if (!puertoValido) return false;

  if (paquete.transport === "TCP") {
    return paquete.destinationService === "AVAILABLE" || paquete.destinationService === "TCP_PORT_CLOSED";
  }

  return paquete.transport === "UDP" && paquete.destinationService === "AVAILABLE";
}

function comoRegistro(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
