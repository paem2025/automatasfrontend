export type ProtocoloTransporte = "TCP" | "UDP" | "ICMP";
export type EstadoServicioDestino = "AVAILABLE" | "TCP_PORT_CLOSED" | "ICMP_TIMEOUT";

export interface ConfiguracionPc {
  ip: string;
  mask: string;
  gateway: string;
}

export interface ConfiguracionInterfazEnrutador {
  ip: string;
  mask: string;
}

export interface ConfiguracionEnrutador {
  eth0: ConfiguracionInterfazEnrutador;
  eth1: ConfiguracionInterfazEnrutador;
}

export interface ConfiguracionPaquete {
  transport: ProtocoloTransporte;
  destinationPort: string;
  destinationService: EstadoServicioDestino;
}

export interface SolicitudSimulacion {
  pc1: ConfiguracionPc;
  pc2: ConfiguracionPc;
  router: ConfiguracionEnrutador;
  packet: ConfiguracionPaquete;
}

export type EstadoPaso = "ok" | "warn" | "error" | "info";

export interface PasoSimulacion {
  description: string;
  status: EstadoPaso;
}

export type EstadoTransicionAutomata = "ok" | "error" | "neutral";

export interface TransicionAutomata {
  from: string;
  symbol: string;
  to: string;
  status: EstadoTransicionAutomata;
}

export interface TransicionDefinicionAutomata {
  from: string;
  symbol: string;
  to: string;
  implicit?: boolean;
}

export interface DefinicionAutomata {
  id: string;
  name: string;
  states: string[];
  alphabet: string[];
  initialState: string;
  finalStates: string[];
  transitions: TransicionDefinicionAutomata[];
  sinkState?: string;
}

export interface AnalisisLenguajeAutomata {
  name: string;
  description: string;
  acceptedLanguage: string;
  processedWord: string[];
  finalState: string;
  result: "ACCEPTED" | "REJECTED" | "NOT_EVALUATED";
  responsibility: string;
}

export interface RespuestaSimulacion {
  delivered: boolean;
  networkAccepted: boolean;
  protocolAccepted: boolean;
  resultLabel: string;
  reachedPath: string[];
  fullPath: string[];
  detectedProtocol: string;
  reason: string;
  steps: PasoSimulacion[];
  networkAutomata?: DefinicionAutomata;
  networkAutomataTrace: TransicionAutomata[];
  protocolAutomata?: DefinicionAutomata;
  protocolAutomataTrace: TransicionAutomata[];
  revisedNetworkAutomata?: DefinicionAutomata;
  revisedNetworkAutomataTrace?: TransicionAutomata[];
  revisedProtocolAutomata?: DefinicionAutomata;
  revisedProtocolAutomataTrace?: TransicionAutomata[];
  revisedNetworkLanguage?: AnalisisLenguajeAutomata;
  revisedProtocolLanguage?: AnalisisLenguajeAutomata;
}
