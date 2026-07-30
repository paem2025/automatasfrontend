export type ClaveCampoValidacion =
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

export type ErroresCamposValidacion = Partial<Record<ClaveCampoValidacion, string>>;

export interface ResultadoValidacion {
  valid: boolean;
  fieldErrors: ErroresCamposValidacion;
  summary: string[];
}
