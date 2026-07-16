import { SimulationRequest } from "../types/simulation";
import { ValidationFieldErrors, ValidationFieldKey, ValidationResult } from "../types/formValidation";

type Octets = [number, number, number, number];

export function validateSimulationInput(payload: SimulationRequest): ValidationResult {
  const fieldErrors: ValidationFieldErrors = {};
  const summary: string[] = [];

  const pc1Ip = validateIPv4("pc1.ip", payload.pc1.ip, fieldErrors, summary);
  const pc1Mask = validateMask("pc1.mask", payload.pc1.mask, fieldErrors, summary);
  const pc1Gateway = validateIPv4("pc1.gateway", payload.pc1.gateway, fieldErrors, summary);

  const pc2Ip = validateIPv4("pc2.ip", payload.pc2.ip, fieldErrors, summary);
  const pc2Mask = validateMask("pc2.mask", payload.pc2.mask, fieldErrors, summary);
  const pc2Gateway = validateIPv4("pc2.gateway", payload.pc2.gateway, fieldErrors, summary);

  const eth0Ip = validateIPv4("router.eth0.ip", payload.router.eth0.ip, fieldErrors, summary);
  const eth0Mask = validateMask("router.eth0.mask", payload.router.eth0.mask, fieldErrors, summary);
  const eth1Ip = validateIPv4("router.eth1.ip", payload.router.eth1.ip, fieldErrors, summary);
  const eth1Mask = validateMask("router.eth1.mask", payload.router.eth1.mask, fieldErrors, summary);

  if (!payload.packet.transport) {
    addError(fieldErrors, summary, "packet.transport", "Debes seleccionar TCP, UDP o ICMP.");
  }

  if (payload.packet.transport !== "ICMP") {
    const portRaw = payload.packet.destinationPort.trim();
    if (!/^\d+$/.test(portRaw)) {
      addError(fieldErrors, summary, "packet.destinationPort", "Puerto destino invalido.");
    } else {
      const port = Number(portRaw);
      if (!Number.isInteger(port) || port < 0 || port > 65535) {
        addError(fieldErrors, summary, "packet.destinationPort", "El puerto debe estar entre 0 y 65535.");
      }
    }
  }

  if (pc1Ip && pc1Mask && pc1Gateway && !isSameNetwork(pc1Ip, pc1Gateway, pc1Mask)) {
    addError(
      fieldErrors,
      summary,
      "pc1.gateway",
      "La puerta de enlace de PC1 debe pertenecer a la misma red que la IP de PC1."
    );
  }

  if (pc2Ip && pc2Mask && pc2Gateway && !isSameNetwork(pc2Ip, pc2Gateway, pc2Mask)) {
    addError(
      fieldErrors,
      summary,
      "pc2.gateway",
      "La puerta de enlace de PC2 debe pertenecer a la misma red que la IP de PC2."
    );
  }

  if (pc1Ip && eth0Ip && eth0Mask && !isSameNetwork(pc1Ip, eth0Ip, eth0Mask)) {
    addError(
      fieldErrors,
      summary,
      "router.eth0.ip",
      "La interfaz eth0 del enrutador debe estar en la red de PC1 para poder enrutar correctamente."
    );
  }

  if (pc2Ip && eth1Ip && eth1Mask && !isSameNetwork(pc2Ip, eth1Ip, eth1Mask)) {
    addError(
      fieldErrors,
      summary,
      "router.eth1.ip",
      "La interfaz eth1 del enrutador debe estar en la red de PC2 para poder enrutar correctamente."
    );
  }

  return {
    valid: summary.length === 0,
    fieldErrors,
    summary
  };
}

function validateIPv4(
  key: ValidationFieldKey,
  value: string,
  fieldErrors: ValidationFieldErrors,
  summary: string[]
): Octets | null {
  const parsed = parseIPv4(value);
  if (!parsed) {
    addError(fieldErrors, summary, key, "Formato IPv4 invalido (ej: 192.168.1.10).");
    return null;
  }
  return parsed;
}

function validateMask(
  key: ValidationFieldKey,
  value: string,
  fieldErrors: ValidationFieldErrors,
  summary: string[]
): Octets | null {
  const parsed = parseIPv4(value);
  if (!parsed || !isMask(parsed)) {
    addError(fieldErrors, summary, key, "Mascara invalida (ej: 255.255.255.0).");
    return null;
  }
  return parsed;
}

function parseIPv4(value: string): Octets | null {
  const parts = value.trim().split(".");
  if (parts.length !== 4) {
    return null;
  }

  if (parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }

  const octets = parts.map((part) => Number(part));
  if (octets.some((octet, index) => Number.isNaN(octet) || octet < 0 || octet > 255 || parts[index] === "")) {
    return null;
  }

  return [octets[0], octets[1], octets[2], octets[3]];
}

function isMask(octets: Octets): boolean {
  const bits = octets.map((octet) => octet.toString(2).padStart(8, "0")).join("");
  return bits !== "00000000000000000000000000000000" && /^1*0*$/.test(bits);
}

function isSameNetwork(a: Octets, b: Octets, mask: Octets): boolean {
  return a.every((value, index) => (value & mask[index]) === (b[index] & mask[index]));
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
