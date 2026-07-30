import { ConfiguracionPaquete, ConfiguracionPc, ConfiguracionEnrutador, SolicitudSimulacion } from "../tipos/simulacion";

export const configuracionPredeterminadaPc1: ConfiguracionPc = {
  ip: "192.168.1.10",
  mask: "255.255.255.0",
  gateway: "192.168.1.1"
};

export const configuracionPredeterminadaPc2: ConfiguracionPc = {
  ip: "10.0.0.20",
  mask: "255.255.255.0",
  gateway: "10.0.0.1"
};

export const configuracionPredeterminadaEnrutador: ConfiguracionEnrutador = {
  eth0: {
    ip: "192.168.1.1",
    mask: "255.255.255.0"
  },
  eth1: {
    ip: "10.0.0.1",
    mask: "255.255.255.0"
  }
};

export const configuracionPredeterminadaPaquete: ConfiguracionPaquete = {
  transport: "TCP",
  destinationPort: "443",
  destinationService: "AVAILABLE"
};

export const recorridoCanonico = ["PC1", "Switch1", "Router1", "Switch2", "PC2"];

export const escenarioDemostracionCorrecto: SolicitudSimulacion = {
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

export const escenarioDemostracionErrorRed: SolicitudSimulacion = {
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

export const escenarioDemostracionErrorProtocolo: SolicitudSimulacion = {
  ...escenarioDemostracionCorrecto,
  pc1: { ...escenarioDemostracionCorrecto.pc1 },
  pc2: { ...escenarioDemostracionCorrecto.pc2 },
  router: {
    eth0: { ...escenarioDemostracionCorrecto.router.eth0 },
    eth1: { ...escenarioDemostracionCorrecto.router.eth1 }
  },
  packet: {
    transport: "TCP",
    destinationPort: "443",
    destinationService: "TCP_PORT_CLOSED"
  }
};
