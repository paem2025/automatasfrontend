// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { simularPaquete } from "../servicios/apiSimulacion";
import type { DefinicionAutomata, RespuestaSimulacion, TransicionAutomata } from "../tipos/simulacion";
import PaginaSimulador from "./PaginaSimulador";

vi.mock("../servicios/apiSimulacion", () => ({ simularPaquete: vi.fn() }));

// Modelo reducido pero completo: llegar no basta; la aceptación exige retorno.
const estados = ["q0", "q8", "qFinal", "qError"];
const simbolos = ["DESTINO_ALCANZADO", "RETORNO_OK", "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"];
const automata: DefinicionAutomata = {
  id: "network-af-revised",
  name: "AFD de red de integración",
  states: estados,
  alphabet: simbolos,
  initialState: "q0",
  finalStates: ["qFinal"],
  sinkState: "qError",
  transitions: estados.flatMap(from => simbolos.map(symbol => ({
    from,
    symbol,
    to: from === "q0" && symbol === "DESTINO_ALCANZADO" ? "q8"
      : from === "q8" && symbol === "RETORNO_OK" ? "qFinal" : "qError"
  })))
};
const traza: TransicionAutomata[] = [
  { from: "q0", symbol: "DESTINO_ALCANZADO", to: "q8", status: "ok" },
  { from: "q8", symbol: "RETORNO_OK", to: "qFinal", status: "ok" }
];
const respuesta: RespuestaSimulacion = {
  delivered: true,
  networkAccepted: true,
  protocolAccepted: true,
  resultLabel: "Paquete entregado correctamente",
  reachedPath: ["PC1", "Switch1", "Router1", "Switch2", "PC2"],
  fullPath: ["PC1", "Switch1", "Router1", "Switch2", "PC2"],
  detectedProtocol: "HTTPS",
  reason: "La red y el protocolo completaron sus recorridos.",
  steps: [],
  networkAutomata: automata,
  networkAutomataTrace: traza,
  protocolAutomataTrace: [],
  revisedNetworkAutomata: automata,
  revisedNetworkAutomataTrace: traza
};

let contenedor: HTMLDivElement;
let raiz: Root;
let descriptorScroll: PropertyDescriptor | undefined;

function boton(texto: string | RegExp, dentro: ParentNode = contenedor): HTMLButtonElement {
  const encontrados = Array.from(dentro.querySelectorAll<HTMLButtonElement>("button"))
    .filter(elemento => typeof texto === "string"
      ? elemento.textContent?.trim() === texto
      : texto.test(elemento.textContent?.trim() ?? ""));
  expect(encontrados, `Debe existir un único botón ${String(texto)}`).toHaveLength(1);
  return encontrados[0];
}

function modales(): HTMLElement[] {
  return Array.from(contenedor.querySelectorAll<HTMLElement>('[role="dialog"]'));
}

async function pulsar(texto: string | RegExp, dentro: ParentNode = contenedor) {
  await act(async () => boton(texto, dentro).click());
}

async function escape() {
  await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
}

async function montar() {
  await act(async () => raiz.render(<StrictMode><PaginaSimulador /></StrictMode>));
}

async function simularYCerrarReproduccion() {
  await pulsar("Simular paquete");
  expect(modales()).toHaveLength(1);
  await pulsar("Cerrar", modales()[0]);
  expect(modales()).toHaveLength(0);
}

describe("integración de teoría y simulación en el centro de control", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.mocked(simularPaquete).mockReset();
    vi.mocked(simularPaquete).mockResolvedValue(structuredClone(respuesta));
    localStorage.clear();
    document.body.style.overflow = "";
    descriptorScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(async () => {
    await act(async () => raiz.unmount());
    contenedor.remove();
    if (descriptorScroll) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", descriptorScroll);
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
    document.body.style.overflow = "";
    localStorage.clear();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("habilita Verificar modelo sólo al recibir la definición revisada, sin duplicar la llamada en StrictMode", async () => {
    let entregar!: (resultado: RespuestaSimulacion) => void;
    vi.mocked(simularPaquete).mockReturnValueOnce(new Promise(resolve => { entregar = resolve; }));
    await montar();
    expect(boton("Verificar modelo").disabled).toBe(true);
    expect(simularPaquete).not.toHaveBeenCalled();

    await pulsar("Simular paquete");
    expect(simularPaquete).toHaveBeenCalledTimes(1);
    expect(boton("Verificar modelo").disabled).toBe(true);

    await act(async () => entregar(structuredClone(respuesta)));
    expect(boton("Verificar modelo").disabled).toBe(false);
    expect(modales()).toHaveLength(1);
    await escape();
    expect(modales()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(simularPaquete).toHaveBeenCalledTimes(1);
  });

  it("sale de Simulando al vencer los 10 segundos y permite reintentar con un modelo revisado", async () => {
    const mensajeTimeout = "El servidor no respondió en 10 segundos. Revisá la conexión y volvé a intentar la simulación.";
    vi.mocked(simularPaquete).mockImplementationOnce(() => new Promise((_, reject) => {
      setTimeout(() => reject(new Error(mensajeTimeout)), 10_000);
    }));
    await montar();

    await pulsar("Simular paquete");
    expect(simularPaquete).toHaveBeenCalledTimes(1);
    expect(boton("Simulando...").disabled).toBe(true);
    expect(boton("Verificar modelo").disabled).toBe(true);

    await act(async () => { await vi.advanceTimersByTimeAsync(9_999); });
    expect(boton("Simulando...").disabled).toBe(true);
    expect(modales()).toHaveLength(0);
    await pulsar("Simulando...");
    expect(simularPaquete).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(contenedor.textContent).not.toContain("Simulando");
    expect(boton("Simular paquete").disabled).toBe(false);
    expect(boton("Verificar modelo").disabled).toBe(true);
    expect(modales()).toHaveLength(1);
    expect(modales()[0].textContent).toContain(mensajeTimeout);

    await pulsar("Cerrar", modales()[0]);
    expect(modales()).toHaveLength(0);
    await simularYCerrarReproduccion();
    expect(simularPaquete).toHaveBeenCalledTimes(2);
    expect(boton("Verificar modelo").disabled).toBe(false);
    expect(contenedor.textContent).not.toContain(mensajeTimeout);
    expect(document.body.style.overflow).toBe("");
  });

  it("no confunde una respuesta legacy con un modelo revisado disponible", async () => {
    const soloLegacy = structuredClone(respuesta);
    delete soloLegacy.revisedNetworkAutomata;
    delete soloLegacy.revisedNetworkAutomataTrace;
    vi.mocked(simularPaquete).mockResolvedValueOnce(soloLegacy);
    await montar();
    await simularYCerrarReproduccion();
    expect(boton("Verificar modelo").disabled).toBe(true);
    expect(boton("Ver resultado").disabled).toBe(false);
  });

  it("conserva complejidad sin simulación previa y retira el acceso a la proyección de escala", async () => {
    await montar();
    expect(contenedor.textContent).not.toMatch(/decidibilidad|bucle de ruteo|¿Qué pasa si crece la red\?/iu);
    expect(boton("Complejidad: Dijkstra vs fuerza bruta").disabled).toBe(false);
    await pulsar("Complejidad: Dijkstra vs fuerza bruta");
    expect(modales()).toHaveLength(1);
    expect(modales()[0].textContent).toContain("Dijkstra");
    expect(modales()[0].textContent).toContain("Fuerza bruta");
    expect(document.body.style.overflow).toBe("hidden");
    await pulsar("Cerrar", modales()[0]);
    expect(modales()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(boton("Verificar modelo").disabled).toBe(true);
    expect(simularPaquete).not.toHaveBeenCalled();
  });

  it("compara modelos y abre complejidad sin repetir la simulación ni dejar diálogos superpuestos", async () => {
    await montar();
    await simularYCerrarReproduccion();
    expect(contenedor.textContent).not.toContain("¿Qué pasa si crece la red?");
    await pulsar("Verificar modelo");
    expect(modales()).toHaveLength(1);
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();
    await pulsar("Comparar", modales()[0]);
    expect(contenedor.querySelector(".vm-resultado h3")?.textContent).toBe("Diferencia encontrada");

    const abrirDetalle = boton("Ver diferencia paso a paso");
    abrirDetalle.focus();
    await pulsar("Ver diferencia paso a paso");
    expect(modales()).toHaveLength(2);
    await pulsar("Siguiente", modales()[1]);
    expect(contenedor.querySelector(".vm-recorrido .vm-acepta")).toBeNull();
    await pulsar("Siguiente", modales()[1]);
    expect(contenedor.querySelector(".vm-recorrido .vm-acepta")?.textContent).toBe("ACEPTAR");
    expect(contenedor.querySelector(".vm-recorrido .vm-rechaza")?.textContent).toBe("RECHAZAR");
    await escape();
    expect(modales()).toHaveLength(1);
    expect(document.activeElement).toBe(abrirDetalle);
    expect(document.body.style.overflow).toBe("hidden");

    await pulsar("Por qué es una reducción");
    expect(modales()).toHaveLength(2);
    await pulsar("Cerrar", modales()[1]);
    expect(modales()).toHaveLength(1);
    const selector = modales()[0].querySelector("select")!;
    await act(async () => {
      selector.value = "renombrado";
      selector.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();
    await pulsar("Comparar", modales()[0]);
    expect(contenedor.querySelector(".vm-resultado h3")?.textContent).toBe("Modelos equivalentes");
    await escape();
    expect(modales()).toHaveLength(0);

    await pulsar(/^Complejidad:/u);
    expect(modales()).toHaveLength(1);
    await pulsar("Iniciar comparación", modales()[0]);
    await act(async () => { vi.advanceTimersByTime(160); });
    await escape();
    expect(modales()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(simularPaquete).toHaveBeenCalledTimes(1);
    expect(boton("Verificar modelo").disabled).toBe(false);
  });

  it.each(["Caso correcto", "Caso con error", "Error de protocolo"])(
    "cargar %s invalida la definición anterior hasta ejecutar otra simulación", async caso => {
      await montar();
      await simularYCerrarReproduccion();
      expect(boton("Verificar modelo").disabled).toBe(false);
      await pulsar(caso);
      expect(boton("Verificar modelo").disabled).toBe(true);
      expect(simularPaquete).toHaveBeenCalledTimes(1);
      expect(modales()).toHaveLength(0);
      await simularYCerrarReproduccion();
      expect(boton("Verificar modelo").disabled).toBe(false);
      expect(simularPaquete).toHaveBeenCalledTimes(2);
    }
  );

  it("un error posterior de la API elimina el modelo anterior sin bloquear los ejemplos independientes", async () => {
    await montar();
    await simularYCerrarReproduccion();
    expect(boton("Verificar modelo").disabled).toBe(false);
    vi.mocked(simularPaquete).mockRejectedValueOnce(new Error("API no disponible para esta prueba"));
    await pulsar("Simular paquete");
    expect(simularPaquete).toHaveBeenCalledTimes(2);
    expect(boton("Verificar modelo").disabled).toBe(true);
    expect(modales()).toHaveLength(1);
    expect(modales()[0].textContent).toContain("API no disponible para esta prueba");
    await escape();
    expect(modales()).toHaveLength(0);
    await pulsar(/^Complejidad:/u);
    expect(modales()).toHaveLength(1);
    await escape();
    expect(modales()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    expect(simularPaquete).toHaveBeenCalledTimes(2);
  });
});
