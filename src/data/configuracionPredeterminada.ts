import { PacketConfig, PcConfig, RouterConfig, SimulationRequest } from "../types/simulation";

export const defaultPc1Config: PcConfig = {
  ip: "192.168.1.10",
  mask: "255.255.255.0",
  gateway: "192.168.1.1"
};

export const defaultPc2Config: PcConfig = {
  ip: "10.0.0.20",
  mask: "255.255.255.0",
  gateway: "10.0.0.1"
};

export const defaultRouterConfig: RouterConfig = {
  eth0: {
    ip: "192.168.1.1",
    mask: "255.255.255.0"
  },
  eth1: {
    ip: "10.0.0.1",
    mask: "255.255.255.0"
  }
};

export const defaultPacketConfig: PacketConfig = {
  transport: "TCP",
  destinationPort: "443",
  destinationService: "AVAILABLE"
};

export const canonicalPath = ["PC1", "Switch1", "Router1", "Switch2", "PC2"];

export const demoSuccessScenario: SimulationRequest = {
  pc1: {
    ip: "192.168.1.10",
    mask: "255.255.255.0",
    gateway: "192.168.1.1"
  },
  pc2: {
    ip: "10.0.0.20",
    mask: "255.255.255.0",
    gateway: "10.0.0.1"
  },
  router: {
    eth0: {
      ip: "192.168.1.1",
      mask: "255.255.255.0"
    },
    eth1: {
      ip: "10.0.0.1",
      mask: "255.255.255.0"
    }
  },
  packet: {
    transport: "TCP",
    destinationPort: "443",
    destinationService: "AVAILABLE"
  }
};

export const demoFailureScenario: SimulationRequest = {
  pc1: {
    ip: "192.168.1.10",
    mask: "255.255.255.0",
    gateway: "192.168.1.1"
  },
  pc2: {
    ip: "10.0.0.20",
    mask: "255.255.255.0",
    gateway: "10.0.0.254"
  },
  router: {
    eth0: {
      ip: "192.168.1.1",
      mask: "255.255.255.0"
    },
    eth1: {
      ip: "10.0.0.1",
      mask: "255.255.255.0"
    }
  },
  packet: {
    transport: "TCP",
    destinationPort: "443",
    destinationService: "AVAILABLE"
  }
};

export const demoProtocolFailureScenario: SimulationRequest = {
  ...demoSuccessScenario,
  pc1: { ...demoSuccessScenario.pc1 },
  pc2: { ...demoSuccessScenario.pc2 },
  router: {
    eth0: { ...demoSuccessScenario.router.eth0 },
    eth1: { ...demoSuccessScenario.router.eth1 }
  },
  packet: {
    transport: "TCP",
    destinationPort: "443",
    destinationService: "TCP_PORT_CLOSED"
  }
};
