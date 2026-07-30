export type TransportProtocol = "TCP" | "UDP";
export type DestinationServiceState = "AVAILABLE" | "TCP_PORT_CLOSED" | "DHCP_NO_RESPONSE";

export interface PcConfig {
  ip: string;
  mask: string;
  gateway: string;
}

export interface RouterInterfaceConfig {
  ip: string;
  mask: string;
}

export interface RouterConfig {
  eth0: RouterInterfaceConfig;
  eth1: RouterInterfaceConfig;
}

export interface PacketConfig {
  transport: TransportProtocol;
  destinationPort: string;
  destinationService: DestinationServiceState;
}

export interface SimulationRequest {
  pc1: PcConfig;
  pc2: PcConfig;
  router: RouterConfig;
  packet: PacketConfig;
}

export type StepStatus = "ok" | "warn" | "error" | "info";

export interface SimulationStep {
  description: string;
  status: StepStatus;
}

export type AutomataTransitionStatus = "ok" | "error" | "neutral";

export interface AutomataTransition {
  from: string;
  symbol: string;
  to: string;
  status: AutomataTransitionStatus;
}

export interface AutomataDefinitionTransition {
  from: string;
  symbol: string;
  to: string;
  implicit?: boolean;
}

export interface AutomataDefinition {
  id: string;
  name: string;
  states: string[];
  alphabet: string[];
  initialState: string;
  finalStates: string[];
  transitions: AutomataDefinitionTransition[];
  sinkState?: string;
}

export interface SimulationResponse {
  delivered: boolean;
  networkAccepted: boolean;
  protocolAccepted: boolean;
  resultLabel: string;
  reachedPath: string[];
  fullPath: string[];
  detectedProtocol: string;
  reason: string;
  steps: SimulationStep[];
  networkAutomata?: AutomataDefinition;
  networkAutomataTrace: AutomataTransition[];
  protocolAutomata?: AutomataDefinition;
  protocolAutomataTrace: AutomataTransition[];
}
