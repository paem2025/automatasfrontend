import { SolicitudSimulacion } from "../tipos/simulacion";
import { ErroresCamposValidacion, ClaveCampoValidacion, ResultadoValidacion } from "../tipos/validacionFormulario";

export function validarEntradaSimulacion(payload: SolicitudSimulacion): ResultadoValidacion {
  const fieldErrors: ErroresCamposValidacion = {};
  const summary: string[] = [];

  exigirValor(fieldErrors, summary, "pc1.ip", payload.pc1.ip, "Completa la IP de PC1.");
  exigirValor(fieldErrors, summary, "pc1.mask", payload.pc1.mask, "Completa la mascara de PC1.");
  exigirValor(fieldErrors, summary, "pc1.gateway", payload.pc1.gateway, "Completa la puerta de enlace de PC1.");
  exigirValor(fieldErrors, summary, "pc2.ip", payload.pc2.ip, "Completa la IP de PC2.");
  exigirValor(fieldErrors, summary, "pc2.mask", payload.pc2.mask, "Completa la mascara de PC2.");
  exigirValor(fieldErrors, summary, "pc2.gateway", payload.pc2.gateway, "Completa la puerta de enlace de PC2.");
  exigirValor(fieldErrors, summary, "router.eth0.ip", payload.router.eth0.ip, "Completa la IP de Router1 eth0.");
  exigirValor(fieldErrors, summary, "router.eth0.mask", payload.router.eth0.mask, "Completa la mascara de Router1 eth0.");
  exigirValor(fieldErrors, summary, "router.eth1.ip", payload.router.eth1.ip, "Completa la IP de Router1 eth1.");
  exigirValor(fieldErrors, summary, "router.eth1.mask", payload.router.eth1.mask, "Completa la mascara de Router1 eth1.");

  if (!payload.packet.transport) {
    agregarError(fieldErrors, summary, "packet.transport", "Debes seleccionar TCP, UDP o ICMP.");
  }

  if (payload.packet.transport !== "ICMP") {
    exigirValor(
      fieldErrors,
      summary,
      "packet.destinationPort",
      payload.packet.destinationPort,
      "Completa el puerto para que el automata pueda validarlo."
    );
  }

  return {
    valid: summary.length === 0,
    fieldErrors,
    summary
  };
}

function exigirValor(
  fieldErrors: ErroresCamposValidacion,
  summary: string[],
  key: ClaveCampoValidacion,
  value: string,
  message: string
) {
  if (!value.trim()) {
    agregarError(fieldErrors, summary, key, message);
  }
}

function agregarError(
  fieldErrors: ErroresCamposValidacion,
  summary: string[],
  key: ClaveCampoValidacion,
  message: string
) {
  fieldErrors[key] = message;
  summary.push(message);
}
