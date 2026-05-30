export type ValidationFieldKey =
  | "pc1.ip"
  | "pc1.mask"
  | "pc1.gateway"
  | "pc2.ip"
  | "pc2.mask"
  | "pc2.gateway"
  | "router.eth0.ip"
  | "router.eth0.mask"
  | "router.eth1.ip"
  | "router.eth1.mask"
  | "packet.transport"
  | "packet.destinationPort";

export type ValidationFieldErrors = Partial<Record<ValidationFieldKey, string>>;

export interface ValidationResult {
  valid: boolean;
  fieldErrors: ValidationFieldErrors;
  summary: string[];
}
