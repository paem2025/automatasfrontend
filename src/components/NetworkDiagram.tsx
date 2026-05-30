import { PcConfig, RouterConfig } from "../types/simulation";
import DeviceCard from "./DeviceCard";

interface NetworkDiagramProps {
  pc1: PcConfig;
  pc2: PcConfig;
  router: RouterConfig;
  path: string[];
  reachedPath: string[];
  delivered: boolean | null;
  isLoading: boolean;
  packetNode: string | null;
  activeLinkIndex: number | null;
  playbackComplete: boolean;
}

export default function NetworkDiagram({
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
}: NetworkDiagramProps) {
  const hasResult = delivered !== null;
  const lastReached = reachedPath[reachedPath.length - 1];

  const deviceMeta: Record<string, { title: string; lines: string[]; deviceType: "pc" | "switch" | "router" }> = {
    PC1: {
      title: "PC1",
      lines: [pc1.ip, `Mask: ${pc1.mask}`, `GW: ${pc1.gateway}`],
      deviceType: "pc"
    },
    Switch1: {
      title: "Switch1",
      lines: ["L2 bridge", "VLAN default"],
      deviceType: "switch"
    },
    Router1: {
      title: "Router1",
      lines: [`eth0: ${router.eth0.ip}`, `eth1: ${router.eth1.ip}`],
      deviceType: "router"
    },
    Switch2: {
      title: "Switch2",
      lines: ["L2 bridge", "VLAN default"],
      deviceType: "switch"
    },
    PC2: {
      title: "PC2",
      lines: [pc2.ip, `Mask: ${pc2.mask}`, `GW: ${pc2.gateway}`],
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
        <p>PC1 -&gt; Switch1 -&gt; Router1 -&gt; Switch2 -&gt; PC2</p>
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
              <DeviceCard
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
