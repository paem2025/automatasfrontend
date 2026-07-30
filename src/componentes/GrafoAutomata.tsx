import { useId, useMemo } from "react";
import { DefinicionAutomata, TransicionAutomata, EstadoTransicionAutomata } from "../tipos/simulacion";
import { inferirEstadosAceptacionObservados } from "../utilidades/aceptacionAutomata";
import { formatearEstadoAutomata, formatearSimboloTransicion } from "../utilidades/etiquetasVisuales";

interface PropiedadesGrafoAutomata {
  automata?: DefinicionAutomata;
  labelMode?: "all" | "used";
  layout?: "normal" | "expanded";
  title?: string;
  subtitle?: string;
  transitions: TransicionAutomata[];
}

interface NodoAutomata {
  id: string;
  x: number;
  y: number;
  status: EstadoTransicionAutomata;
}

const RADIO_NODO = 32;

interface ConfiguracionDisposicionGrafo {
  height: number;
  mainY: number;
  branchY: number;
  marginX: number;
  nodeGap: number;
}

const DISPOSICIONES_GRAFO: Record<NonNullable<PropiedadesGrafoAutomata["layout"]>, ConfiguracionDisposicionGrafo> = {
  normal: {
    height: 205,
    mainY: 94,
    branchY: 94,
    marginX: 72,
    nodeGap: 154
  },
  expanded: {
    height: 320,
    mainY: 124,
    branchY: 242,
    marginX: 96,
    nodeGap: 186
  }
};

const PRIORIDAD_ESTADOS: Record<EstadoTransicionAutomata, number> = {
  neutral: 0,
  ok: 1,
  error: 2
};

export default function GrafoAutomata({
  automata,
  labelMode = "all",
  layout = "normal",
  title,
  subtitle,
  transitions
}: PropiedadesGrafoAutomata) {
  const rawId = useId();
  const graphId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const layoutConfig = DISPOSICIONES_GRAFO[layout];

  const graphTransitions = useMemo(
    () => (automata ? decorarTransicionesDefinicion(automata, transitions) : transitions),
    [automata, transitions]
  );
  const graph = useMemo(() => construirGrafo(graphTransitions, automata, layout, layoutConfig), [automata, graphTransitions, layout, layoutConfig]);
  const markerIds: Record<EstadoTransicionAutomata, string> = {
    ok: `${graphId}-arrow-ok`,
    error: `${graphId}-arrow-error`,
    neutral: `${graphId}-arrow-neutral`
  };

  if (graphTransitions.length === 0) {
    return (
      <section className="automata-graph-card">
        {title && (
          <header className="automata-graph-header">
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </header>
        )}
        <p className="muted-copy">Sin transiciones para mostrar.</p>
      </section>
    );
  }

  return (
    <section className={`automata-graph-card automata-graph-card-${layout}`} aria-label={title}>
      {title && (
        <header className="automata-graph-header">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </header>
      )}

      <div className="automata-formal-row" aria-label="Definicion formal del automata">
        <span>E = {formatearConjunto(graph.stateIds, formatearEstadoAutomata)}</span>
        <span>Σ = {formatearConjunto(graph.alphabet, formatearSimboloTransicion)}</span>
        <span>e₀ = {formatearEstadoAutomata(graph.startState)}</span>
        <span>F (aceptación) = {formatearConjunto(graph.finalStates, formatearEstadoAutomata)}</span>
      </div>

      <div className="automata-graph-stage">
        <svg
          className="automata-svg"
          role="img"
          aria-label={`Diagrama de ${title ?? "automata"}`}
          viewBox={`0 0 ${graph.width} ${layoutConfig.height}`}
          style={{ minWidth: `${graph.width}px` }}
        >
          <defs>
            {(["ok", "error", "neutral"] as EstadoTransicionAutomata[]).map((status) => (
              <marker
                className={`automata-marker automata-marker-${status}`}
                id={markerIds[status]}
                key={status}
                markerHeight="10"
                markerWidth="10"
                orient="auto"
                refX="8"
                refY="5"
                viewBox="0 0 10 10"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" />
              </marker>
            ))}
          </defs>

          <g className="automata-start-arrow">
            <path d={`M 18 ${graph.startNode.y} L ${graph.startNode.x - RADIO_NODO - 10} ${graph.startNode.y}`} />
            <text x="20" y={graph.startNode.y - 10}>
              inicio
            </text>
          </g>

          {graphTransitions.map((transition, index) => (
            <AristaAutomata
              key={`${transition.from}-${transition.symbol}-${transition.to}-${index}`}
              index={index}
              markerId={markerIds[transition.status]}
              nodes={graph.nodeMap}
              showLabel={labelMode === "all" || transition.status !== "neutral"}
              transition={transition}
            />
          ))}

          {graph.nodes.map((node) => (
            <EstadoAutomata
              finalStates={graph.finalStates}
              key={node.id}
              node={node}
              startState={graph.startState}
            />
          ))}
        </svg>
      </div>

      <div className="automata-graph-legend" aria-label="Leyenda del automata">
        <span className="automata-legend-ok">Transicion valida</span>
        <span className="automata-legend-error">Transicion de rechazo</span>
        <span className="automata-legend-neutral">No usada en este recorrido</span>
        <span className="automata-legend-final">Estado de aceptación</span>
      </div>
    </section>
  );
}

function AristaAutomata({
  index,
  markerId,
  nodes,
  showLabel,
  transition
}: {
  index: number;
  markerId: string;
  nodes: Map<string, NodoAutomata>;
  showLabel: boolean;
  transition: TransicionAutomata;
}) {
  const fromNode = nodes.get(transition.from);
  const toNode = nodes.get(transition.to);

  if (!fromNode || !toNode) {
    return null;
  }

  const labelLines = dividirEtiqueta(formatearSimboloTransicion(transition.symbol), 20);
  const labelWidth = Math.min(152, Math.max(58, Math.max(...labelLines.map((line) => line.length)) * 7 + 16));
  const labelHeight = labelLines.length * 15 + 10;

  if (fromNode.id === toNode.id) {
    const loopTop = fromNode.y - RADIO_NODO - 42;
    return (
      <g className={`automata-edge automata-edge-${transition.status}`}>
        <path
          d={`M ${fromNode.x - 12} ${fromNode.y - RADIO_NODO} C ${fromNode.x - 58} ${loopTop}, ${
            fromNode.x + 58
          } ${loopTop}, ${fromNode.x + 12} ${fromNode.y - RADIO_NODO}`}
          markerEnd={`url(#${markerId})`}
        >
          <title>{`${formatearEstadoAutomata(transition.from)} --${formatearSimboloTransicion(transition.symbol)}--> ${formatearEstadoAutomata(
            transition.to
          )}`}</title>
        </path>
        {showLabel && <EtiquetaTransicion height={labelHeight} lines={labelLines} width={labelWidth} x={fromNode.x} y={loopTop - 8} />}
      </g>
    );
  }

  const direction = toNode.x > fromNode.x ? 1 : -1;
  const distance = Math.abs(toNode.x - fromNode.x);
  const startX = fromNode.x + direction * RADIO_NODO;
  const endX = toNode.x - direction * RADIO_NODO;
  const sameLane = Math.abs(fromNode.y - toNode.y) < 8;
  const curve = sameLane ? (direction > 0 ? -32 - (index % 2) * 8 : 42 + (index % 2) * 10) : 72 + (index % 3) * 12;
  const controlOffset = Math.max(46, distance * 0.38);
  const labelX = (startX + endX) / 2;
  const labelY = sameLane
    ? fromNode.y + curve - (curve < 0 ? 10 : -18)
    : Math.max(fromNode.y, toNode.y) - 34 - (index % 3) * 10;

  return (
    <g className={`automata-edge automata-edge-${transition.status}`}>
      <path
        d={`M ${startX} ${fromNode.y} C ${startX + direction * controlOffset} ${fromNode.y + curve}, ${
          endX - direction * controlOffset
        } ${toNode.y + curve}, ${endX} ${toNode.y}`}
        markerEnd={`url(#${markerId})`}
      >
        <title>{`${formatearEstadoAutomata(transition.from)} --${formatearSimboloTransicion(transition.symbol)}--> ${formatearEstadoAutomata(
          transition.to
        )}`}</title>
      </path>
      {showLabel && <EtiquetaTransicion height={labelHeight} lines={labelLines} width={labelWidth} x={labelX} y={labelY} />}
    </g>
  );
}

function EstadoAutomata({
  finalStates,
  node,
  startState
}: {
  finalStates: string[];
  node: NodoAutomata;
  startState: string;
}) {
  const isStart = node.id === startState;
  const isFinal = finalStates.includes(node.id);
  const labelLines = dividirEtiqueta(formatearEstadoAutomata(node.id), 13);

  return (
    <g
      className={`automata-state automata-state-${node.status} ${isStart ? "automata-state-start" : ""} ${
        isFinal ? "automata-state-final" : ""
      }`}
    >
      <circle cx={node.x} cy={node.y} r={RADIO_NODO} />
      {isFinal && <circle className="automata-state-final-ring" cx={node.x} cy={node.y} r={RADIO_NODO - 6} />}
      <text x={node.x} y={node.y - (labelLines.length - 1) * 7}>
        {labelLines.map((line, index) => (
          <tspan dy={index === 0 ? 0 : 14} key={`${line}-${index}`} x={node.x}>
            {line}
          </tspan>
        ))}
      </text>
      {isStart && (
        <text className="automata-state-note" x={node.x} y={node.y + RADIO_NODO + 22}>
          inicial
        </text>
      )}
      {isFinal && (
        <text className="automata-state-note" x={node.x} y={node.y + RADIO_NODO + 22}>
          aceptación
        </text>
      )}
    </g>
  );
}

function EtiquetaTransicion({ height, lines, width, x, y }: { height: number; lines: string[]; width: number; x: number; y: number }) {
  return (
    <g className="automata-edge-label">
      <rect height={height} rx="6" width={width} x={x - width / 2} y={y - height / 2} />
      <text x={x} y={y - (lines.length - 1) * 7 + 4}>
        {lines.map((line, index) => (
          <tspan dy={index === 0 ? 0 : 14} key={`${line}-${index}`} x={x}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}

function construirGrafo(
  transitions: TransicionAutomata[],
  automata: DefinicionAutomata | undefined,
  layout: NonNullable<PropiedadesGrafoAutomata["layout"]>,
  layoutConfig: ConfiguracionDisposicionGrafo
) {
  const stateIds: string[] = automata?.states ? [...automata.states] : [];
  const alphabet: string[] = automata?.alphabet ? [...automata.alphabet] : [];
  const nodeStatus = new Map<string, EstadoTransicionAutomata>();

  transitions.forEach((transition) => {
    agregarUnico(stateIds, transition.from);
    agregarUnico(stateIds, transition.to);
    agregarUnico(alphabet, transition.symbol);
    combinarEstado(nodeStatus, transition.from, transition.status);
    combinarEstado(nodeStatus, transition.to, transition.status);
  });

  const branchedStates = layout === "expanded" ? stateIds.filter(esEstadoDeRama) : [];
  const mainStates = layout === "expanded" ? stateIds.filter((state) => !esEstadoDeRama(state)) : stateIds;
  const width = Math.max(520, layoutConfig.marginX * 2 + (mainStates.length - 1) * layoutConfig.nodeGap);
  const mainNodes = mainStates.map((id, index) => ({
    id,
    x: layoutConfig.marginX + index * layoutConfig.nodeGap,
    y: layoutConfig.mainY,
    status: nodeStatus.get(id) ?? "neutral"
  }));
  const mainNodeMap = new Map(mainNodes.map((node) => [node.id, node]));
  const branchNodes = branchedStates.map((id, index) => ({
    id,
    x: obtenerPosicionXRama(id, transitions, mainNodeMap, width, layoutConfig.marginX, index, branchedStates.length),
    y: layoutConfig.branchY,
    status: nodeStatus.get(id) ?? "neutral"
  }));
  const nodes = [...mainNodes, ...branchNodes].sort((a, b) => stateIds.indexOf(a.id) - stateIds.indexOf(b.id));
  const startState = automata?.initialState ?? transitions[0]?.from ?? stateIds[0];

  return {
    alphabet,
    finalStates: automata?.finalStates ?? inferirEstadosAceptacionObservados(transitions),
    nodeMap: new Map(nodes.map((node) => [node.id, node])),
    nodes,
    startNode: nodes.find((node) => node.id === startState) ?? nodes[0],
    startState,
    stateIds,
    width
  };
}

function obtenerPosicionXRama(
  stateId: string,
  transitions: TransicionAutomata[],
  mainNodeMap: Map<string, NodoAutomata>,
  width: number,
  marginX: number,
  index: number,
  total: number
) {
  const incomingSources = transitions
    .filter((transition) => transition.to === stateId)
    .map((transition) => mainNodeMap.get(transition.from)?.x)
    .filter((value): value is number => typeof value === "number");

  if (incomingSources.length > 0) {
    const average = incomingSources.reduce((sum, value) => sum + value, 0) / incomingSources.length;
    const offset = total > 1 ? (index - (total - 1) / 2) * 118 : 0;
    return limitar(average + offset, marginX + RADIO_NODO, width - marginX - RADIO_NODO);
  }

  return marginX + index * 142;
}

function esEstadoDeRama(state: string) {
  return /error|rechazo/i.test(state);
}

function limitar(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function decorarTransicionesDefinicion(automata: DefinicionAutomata, trace: TransicionAutomata[]): TransicionAutomata[] {
  return automata.transitions.filter((transition) => !transition.implicit).map((transition) => {
    const used = trace.find((item) => item.from === transition.from && item.symbol === transition.symbol && item.to === transition.to);
    return {
      ...transition,
      status: used?.status ?? "neutral"
    };
  });
}

function agregarUnico(values: string[], value: string) {
  if (!values.includes(value)) {
    values.push(value);
  }
}

function combinarEstado(statusMap: Map<string, EstadoTransicionAutomata>, state: string, status: EstadoTransicionAutomata) {
  const current = statusMap.get(state) ?? "neutral";
  if (PRIORIDAD_ESTADOS[status] > PRIORIDAD_ESTADOS[current]) {
    statusMap.set(state, status);
  }
}

function dividirEtiqueta(label: string, maxLength: number): string[] {
  if (label.length <= maxLength) {
    return [label];
  }

  const chunks = label.split(/[\s_]+/);
  if (chunks.length === 1) {
    return [label.slice(0, maxLength - 3) + "...", label.slice(maxLength - 3, maxLength * 2 - 6) + "..."];
  }

  const lines: string[] = [];
  let current = "";
  chunks.forEach((chunk) => {
    const candidate = current ? `${current} ${chunk}` : chunk;
    if (candidate.length > maxLength && current) {
      lines.push(current);
      current = chunk;
      return;
    }

    current = candidate;
  });

  if (current) {
    lines.push(current);
  }

  if (lines.length <= 2) {
    return lines;
  }

  return [lines[0], `${lines.slice(1).join(" ").slice(0, maxLength - 3)}...`];
}

function formatearConjunto(values: string[], formatter: (value: string) => string): string {
  const visible = values.length > 5 ? values.slice(0, 5).concat("...") : values;
  return `{${visible.map((value) => (value === "..." ? value : formatter(value))).join(", ")}}`;
}
