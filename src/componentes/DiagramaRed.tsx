import { ConfiguracionPc, ConfiguracionEnrutador } from "../tipos/simulacion";
import { formatearNombreDispositivo, formatearRecorridoRed } from "../utilidades/etiquetasVisuales";
import TarjetaDispositivo from "./TarjetaDispositivo";

interface PropiedadesDiagramaRed {
  pc1: ConfiguracionPc;
  pc2: ConfiguracionPc;
  router: ConfiguracionEnrutador;
  path: string[];
  reachedPath: string[];
  delivered: boolean | null;
  isLoading: boolean;
  packetNode: string | null;
  activeLinkIndex: number | null;
  playbackComplete: boolean;
}

export default function DiagramaRed({
  pc1,
  pc2,
  router,
  path,
  reachedPath,
  delivered,
  isLoading,
  packetNode,
  activeLinkIndex,
  playbackComplete
}: PropiedadesDiagramaRed) {
  const hasResult = delivered !== null;
  const lastReached = reachedPath[reachedPath.length - 1];

  const deviceMeta: Record<string, { title: string; lines: string[]; deviceType: "pc" | "switch" | "router" }> = {
    PC1: {
      title: formatearNombreDispositivo("PC1"),
      lines: [pc1.ip, `Mascara: ${pc1.mask}`, `Puerta enlace: ${pc1.gateway}`],
      deviceType: "pc"
    },
    Switch1: {
      title: formatearNombreDispositivo("Switch1"),
      lines: ["Conmutacion L2", "VLAN predeterminada"],
      deviceType: "switch"
    },
    Router1: {
      title: formatearNombreDispositivo("Router1"),
      lines: [`eth0: ${router.eth0.ip}`, `eth1: ${router.eth1.ip}`],
      deviceType: "router"
    },
    Switch2: {
      title: formatearNombreDispositivo("Switch2"),
      lines: ["Conmutacion L2", "VLAN predeterminada"],
      deviceType: "switch"
    },
    PC2: {
      title: formatearNombreDispositivo("PC2"),
      lines: [pc2.ip, `Mascara: ${pc2.mask}`, `Puerta enlace: ${pc2.gateway}`],
      deviceType: "pc"
    }
  };

  const nodeStatus = (name: string, index: number): "neutral" | "ok" | "active" | "error" => {
    if (isLoading) {
      if (reachedPath.length === 0 && index === 0) {
        return "active";
      }
      return reachedPath.includes(name) ? "active" : "neutral";
    }

    if (!hasResult) {
      return "neutral";
    }

    if (packetNode === name) {
      if (delivered === false && playbackComplete && name === lastReached) {
        return "error";
      }
      return "active";
    }

    if (!reachedPath.includes(name)) {
      return "neutral";
    }

    return "ok";
  };

  const linkStatus = (
    leftNode: string,
    rightNode: string,
    index: number
  ): "neutral" | "ok" | "active" | "error" => {
    if (isLoading) {
      if (reachedPath.length === 0 && index === 0) {
        return "active";
      }
      return index < reachedPath.length - 1 ? "active" : "neutral";
    }

    if (!hasResult) {
      return "neutral";
    }

    if (activeLinkIndex === index) {
      return "active";
    }

    const leftIndex = reachedPath.indexOf(leftNode);
    const rightIndex = reachedPath.indexOf(rightNode);
    if (leftIndex >= 0 && rightIndex === leftIndex + 1) {
      return "ok";
    }

    return "neutral";
  };

  return (
    <section className="panel diagram-panel">
      <header className="panel-header">
        <h2>Topologia</h2>
        <p>{formatearRecorridoRed(path)}</p>
        <div className="diagram-legend">
          <span className="legend-item legend-ok">Ruta validada</span>
          <span className="legend-item legend-active">Dato en transito</span>
          <span className="legend-item legend-error">Punto de error</span>
        </div>
      </header>

      <div className="diagram-track">
        {path.map((node, index) => {
          const current = deviceMeta[node];
          const next = path[index + 1];

          return (
            <div className="diagram-node" key={node}>
              <TarjetaDispositivo
                title={current.title}
                lines={current.lines}
                status={nodeStatus(node, index)}
                showPacket={packetNode === node}
                deviceType={current.deviceType}
              />
              {next && (
                <div className={`diagram-link link-${linkStatus(node, next, index)}`}>
                  <span className="arrow-token">--&gt;</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
