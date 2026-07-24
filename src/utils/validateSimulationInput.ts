import { SimulationRequest } from "../types/simulation";
import { ValidationFieldErrors, ValidationFieldKey, ValidationResult } from "../types/formValidation";

export function validateSimulationInput(payload: SimulationRequest): ValidationResult {
  const fieldErrors: ValidationFieldErrors = {};
  const summary: string[] = [];

  requireValue(fieldErrors, summary, "pc1.ip", payload.pc1.ip, "Completa la IP de PC1.");
  requireValue(fieldErrors, summary, "pc1.mask", payload.pc1.mask, "Completa la mascara de PC1.");
  requireValue(fieldErrors, summary, "pc1.gateway", payload.pc1.gateway, "Completa la puerta de enlace de PC1.");
  requireValue(fieldErrors, summary, "pc2.ip", payload.pc2.ip, "Completa la IP de PC2.");
  requireValue(fieldErrors, summary, "pc2.mask", payload.pc2.mask, "Completa la mascara de PC2.");
  requireValue(fieldErrors, summary, "pc2.gateway", payload.pc2.gateway, "Completa la puerta de enlace de PC2.");
  requireValue(fieldErrors, summary, "router.eth0.ip", payload.router.eth0.ip, "Completa la IP de Router1 eth0.");
  requireValue(fieldErrors, summary, "router.eth0.mask", payload.router.eth0.mask, "Completa la mascara de Router1 eth0.");
  requireValue(fieldErrors, summary, "router.eth1.ip", payload.router.eth1.ip, "Completa la IP de Router1 eth1.");
  requireValue(fieldErrors, summary, "router.eth1.mask", payload.router.eth1.mask, "Completa la mascara de Router1 eth1.");

  if (!payload.packet.transport) {
    addError(fieldErrors, summary, "packet.transport", "Debes seleccionar TCP, UDP o ICMP.");
  }

  if (payload.packet.transport !== "ICMP") {
    requireValue(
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

function requireValue(
  fieldErrors: ValidationFieldErrors,
  summary: string[],
  key: ValidationFieldKey,
  value: string,
  message: string
) {
  if (!value.trim()) {
    addError(fieldErrors, summary, key, message);
  }
}

function addError(
  fieldErrors: ValidationFieldErrors,
  summary: string[],
  key: ValidationFieldKey,
  message: string
) {
  fieldErrors[key] = message;
  summary.push(message);
}
