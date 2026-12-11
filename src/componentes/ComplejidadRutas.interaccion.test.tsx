// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ComplejidadRutas from "./ComplejidadRutas";

let contenedor: HTMLDivElement;
let raiz: Root;

function boton(texto: string): HTMLButtonElement {
  const encontrado = [...contenedor.querySelectorAll("button")].find(b => b.textContent === texto);
  if (!encontrado) throw new Error(`No se encontró el botón ${texto}`);
  return encontrado;
}

function pulsar(texto: string) {
  act(() => boton(texto).click());
}

function velocidad(valor: string) {
  act(() => {
    const selector = contenedor.querySelector("select")!;
    selector.value = valor;
    selector.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function cambiarCantidad(valor: string) {
  act(() => {
    const entrada = contenedor.querySelector('input[type="range"]')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(entrada, valor);
    entrada.dispatchEvent(new Event("input", { bubbles: true }));
    entrada.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function cuadros(cantidad: number) {
  act(() => vi.advanceTimersByTime(160 * cantidad));
}

function progreso(nombre: "Dijkstra" | "fuerza bruta"): number {
  return Number(contenedor.querySelector(`[aria-label="Progreso de ${nombre}"]`)!.getAttribute("aria-valuenow"));
}

beforeEach(() => {
  vi.useFakeTimers();
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  act(() => raiz.render(<StrictMode><ComplejidadRutas /></StrictMode>));
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
});

describe("ComplejidadRutas en StrictMode", () => {
  it("revela las rondas y sus mejoras reales sin adelantar la ruta óptima", () => {
    expect(contenedor.querySelector('[data-testid="ronda-dijkstra"]')?.textContent).toContain("A empieza con distancia 0");
    expect(contenedor.querySelectorAll(".mt-tabla-rondas tbody tr")).toHaveLength(0);
    const detalle = contenedor.querySelector<HTMLDetailsElement>(".mt-detalle-rondas")!;
    expect(detalle.open).toBe(false);
    act(() => detalle.querySelector("summary")!.click());
    expect(detalle.open).toBe(true);
    pulsar("Iniciar comparación");
    cuadros(1);
    expect(contenedor.querySelector('[data-testid="ronda-dijkstra"]')?.textContent).toBe("Ronda 1/7: fija A con distancia 0; 6 mejoras de distancia.");
    expect(contenedor.querySelectorAll(".mt-tabla-rondas tbody tr")).toHaveLength(1);
    expect(contenedor.querySelectorAll(".mt-tabla-rondas li")).toHaveLength(6);
    expect(contenedor.querySelector(".mt-tabla-rondas")?.textContent).toContain("∞ →");
    const grafoDijkstra = contenedor.querySelector(".mt-carril svg")!;
    expect(grafoDijkstra.querySelectorAll(".mt-arista-relajada")).toHaveLength(6);
    expect(grafoDijkstra.querySelectorAll(".mt-arista-mejor")).toHaveLength(0);
    cuadros(6);
    expect(contenedor.querySelectorAll(".mt-tabla-rondas tbody tr")).toHaveLength(7);
    expect(contenedor.querySelector('[data-testid="ronda-dijkstra"]')?.textContent).toBe("Ronda 7/7: fija B con distancia 16; 0 mejoras de distancia.");
    expect(grafoDijkstra.querySelectorAll(".mt-arista-relajada")).toHaveLength(0);
    expect(grafoDijkstra.querySelectorAll(".mt-arista-mejor").length).toBeGreaterThan(0);
    pulsar("Reiniciar");
    expect(contenedor.querySelectorAll(".mt-tabla-rondas tbody tr")).toHaveLength(0);
    expect(grafoDijkstra.querySelectorAll(".mt-arista-mejor")).toHaveLength(0);
  });

  it.each(["sin iniciar", "corriendo", "pausada"])("muestra el resultado precalculado de n=9 con la reproducción %s", estado => {
    cambiarCantidad("9");
    expect(contenedor.querySelector('[data-testid="tiempo-reproduccion"]')?.textContent).toContain("14 min 13 s");
    expect(contenedor.querySelector('[data-testid="tiempo-reproduccion"]')?.textContent).toContain("no acelera ni mide el cálculo de CPU");
    if (estado !== "sin iniciar") {
      pulsar("Iniciar comparación");
      cuadros(2);
      expect(progreso("fuerza bruta")).toBe(36);
      if (estado === "pausada") pulsar("Pausar");
    }
    pulsar("Mostrar resultado");
    expect(progreso("Dijkstra")).toBe(162);
    expect(progreso("fuerza bruta")).toBe(95901);
    expect(contenedor.textContent).toContain("13.700 / 13.700");
    expect(contenedor.textContent).toContain("Terminó: mismo costo 24");
    expect(contenedor.querySelectorAll(".mt-tabla-rondas tbody tr")).toHaveLength(9);
    expect(contenedor.querySelector('[data-testid="tiempo-reproduccion"]')?.textContent).toContain("aproximadamente 0 s");
    expect(boton("Mostrar resultado").disabled).toBe(true);
    expect(boton("Finalizado").disabled).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    cuadros(100);
    expect(progreso("fuerza bruta")).toBe(95901);
    pulsar("Reiniciar");
    expect(progreso("fuerza bruta")).toBe(0);
    expect(boton("Mostrar resultado").disabled).toBe(false);
  });

  it("termina con 326 caminos y 1631 sumas al 100%, sin perder resultados por dobles actualizadores", () => {
    expect(progreso("Dijkstra")).toBe(0);
    expect(progreso("fuerza bruta")).toBe(0);
    pulsar("Iniciar comparación");
    cuadros(200);
    expect(progreso("Dijkstra")).toBe(98);
    expect(progreso("fuerza bruta")).toBe(1631);
    expect(contenedor.querySelector('[data-testid="cifras-fuerza-bruta"]')?.textContent).toContain("326 / 326");
    expect(contenedor.querySelector('[data-testid="cifras-fuerza-bruta"]')?.textContent).toContain("1.631 / 1.631 sumas · 100.00 %");
    expect(contenedor.textContent).toContain("Terminó: mismo costo 16");
    expect(boton("Finalizado").disabled).toBe(true);
    cuadros(100);
    expect(progreso("fuerza bruta")).toBe(1631);
  });

  it("cambiar velocidad sólo afecta a los cuadros futuros y no retrocede Dijkstra", () => {
    pulsar("Iniciar comparación");
    cuadros(2);
    expect(progreso("Dijkstra")).toBe(28);
    expect(progreso("fuerza bruta")).toBe(28);
    velocidad("10");
    expect(progreso("Dijkstra")).toBe(28);
    cuadros(1);
    expect(progreso("Dijkstra")).toBe(98);
    expect(progreso("fuerza bruta")).toBe(168);
    velocidad("1");
    expect(progreso("Dijkstra")).toBe(98);
    expect(progreso("fuerza bruta")).toBe(168);
    cuadros(1);
    expect(progreso("fuerza bruta")).toBe(182);
    cuadros(200);
    expect(progreso("fuerza bruta")).toBe(1631);
    expect(contenedor.textContent).toContain("326 / 326");
  });

  it("pausa, continúa y reinicia sin arrastrar progreso", () => {
    pulsar("Iniciar comparación");
    cuadros(2);
    pulsar("Pausar");
    cuadros(20);
    expect(progreso("fuerza bruta")).toBe(28);
    velocidad("10");
    cuadros(20);
    expect(progreso("fuerza bruta")).toBe(28);
    pulsar("Continuar");
    cuadros(1);
    expect(progreso("fuerza bruta")).toBe(168);
    pulsar("Reiniciar");
    expect(progreso("Dijkstra")).toBe(0);
    expect(progreso("fuerza bruta")).toBe(0);
    cuadros(20);
    expect(progreso("fuerza bruta")).toBe(0);
    pulsar("Iniciar comparación");
    cuadros(1);
    expect(progreso("fuerza bruta")).toBe(140);
  });

  it("cambiar n detiene y reinicia ambos recorridos con la nueva cuenta", () => {
    pulsar("Iniciar comparación");
    cuadros(2);
    cambiarCantidad("4");
    expect(progreso("Dijkstra")).toBe(0);
    expect(progreso("fuerza bruta")).toBe(0);
    cuadros(20);
    expect(progreso("Dijkstra")).toBe(0);
    pulsar("Iniciar comparación");
    cuadros(4);
    expect(progreso("Dijkstra")).toBe(32);
    expect(progreso("fuerza bruta")).toBe(11);
    expect(contenedor.textContent).toContain("5 / 5");
    expect(boton("Finalizado").disabled).toBe(true);
    cambiarCantidad("9");
    expect(progreso("Dijkstra")).toBe(0);
    expect(progreso("fuerza bruta")).toBe(0);
    velocidad("1000");
    pulsar("Iniciar comparación");
    cuadros(20);
    expect(progreso("Dijkstra")).toBe(162);
    expect(progreso("fuerza bruta")).toBe(95901);
    expect(contenedor.textContent).toContain("13.700 / 13.700");
  });

  it("explica n, el modelo de costo y el carácter hipotético sin llamar exponencial al factorial", () => {
    expect(contenedor.textContent).toContain("n cuenta todos los vértices, incluidos A y B");
    expect(contenedor.textContent).toContain("no una carrera de tiempo real");
    expect(contenedor.textContent).toContain("No son instrucciones de CPU equivalentes");
    expect(contenedor.textContent).toContain("Θ((n−1)!) · factorial");
    expect(contenedor.textContent).not.toContain("O(n!) · exponencial");
    expect(contenedor.textContent).toContain("3,13 × 10¹⁷ sumas");
    expect(contenedor.textContent).toContain("su optimización es NP-difícil");
  });
});
