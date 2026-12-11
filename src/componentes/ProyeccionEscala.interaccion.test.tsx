// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { simularPaquete } from "../servicios/apiSimulacion";
import PaginaSimulador from "./PaginaSimulador";
import ProyeccionEscala from "./ProyeccionEscala";

vi.mock("../servicios/apiSimulacion", () => ({ simularPaquete: vi.fn() }));

let contenedor: HTMLDivElement;
let raiz: Root;

function boton(texto: string): HTMLButtonElement {
  const encontrados = Array.from(contenedor.querySelectorAll<HTMLButtonElement>("button"))
    .filter(elemento => elemento.textContent?.trim() === texto);
  expect(encontrados, `Debe existir un único botón ${texto}`).toHaveLength(1);
  return encontrados[0];
}

function pulsar(texto: string) {
  act(() => boton(texto).click());
}

function seleccionar(etiqueta: string, valor: string) {
  const label = Array.from(contenedor.querySelectorAll("label"))
    .find(elemento => elemento.firstChild?.textContent?.trim() === etiqueta);
  const selector = label?.querySelector("select");
  if (!selector) throw new Error(`No se encontró el selector ${etiqueta}`);
  act(() => {
    selector.value = valor;
    selector.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function total(): string | null | undefined {
  return contenedor.querySelector('[data-testid="pruebas-proyectadas"]')?.textContent;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.mocked(simularPaquete).mockReset();
  localStorage.clear();
  document.body.style.overflow = "";
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  localStorage.clear();
  document.body.style.overflow = "";
  vi.unstubAllGlobals();
});

describe("interacción de la proyección de escala en StrictMode", () => {
  it("cambia servicios y recorre las seis comparaciones sin incluir al origen entre los destinos", () => {
    act(() => raiz.render(<StrictMode><ProyeccionEscala /></StrictMode>));
    expect(total()).toBe("253");
    expect(contenedor.textContent).toContain("no paquetes ni saltos");
    expect(contenedor.textContent).toContain("PC1 está fuera de ellas y no se incluye en las PCs contadas");
    expect(boton("Anterior").disabled).toBe(true);
    seleccionar("Servicios por destino", "2");
    const totales = ["506", "25.300", "50.600", "131.066", "6.553.300", "13.106.600"];
    for (const [paso, esperado] of totales.entries()) {
      expect(total()).toBe(esperado);
      expect(contenedor.textContent).toContain(`Paso ${paso + 1} de 6`);
      if (paso < totales.length - 1) pulsar(paso === 2 ? "Empezar /16 con 1 subred" : "Siguiente");
    }
    expect(boton("Siguiente").disabled).toBe(true);
    pulsar("Anterior");
    expect(total()).toBe("6.553.300");
    pulsar("/24");
    expect(total()).toBe("25.300");
    expect(contenedor.textContent).toContain("Paso 2 de 6");
    const filaUnaSubred = contenedor.querySelector<HTMLButtonElement>('[aria-label="1 subred: 506 pruebas"]')!;
    act(() => filaUnaSubred.click());
    expect(total()).toBe("506");
    expect(boton("Anterior").disabled).toBe(true);
    expect(simularPaquete).not.toHaveBeenCalled();
  });

  it("distingue las PCs conocidas del barrido IPv6 y conserva los servicios al cambiar de escenario", () => {
    act(() => raiz.render(<StrictMode><ProyeccionEscala /></StrictMode>));
    seleccionar("Servicios por destino", "3");
    seleccionar("Escenario", "ipv4-255");
    expect(total()).toBe("765");
    expect(contenedor.querySelectorAll(".pe-servicios li")).toHaveLength(3);
    seleccionar("Escenario", "ipv6");
    expect(total()).toBe("765");
    expect(boton("Solo 255 PCs conocidas").getAttribute("aria-pressed")).toBe("true");
    pulsar("Toda la /64");
    expect(total()).toBe("55.340.232.221.128.654.848");
    expect(contenedor.textContent).toContain("Son intentos, no respuestas exitosas");
    expect(contenedor.textContent).toContain("No es un tiempo medido");
    expect(boton("Toda la /64").getAttribute("aria-pressed")).toBe("true");
    pulsar("¿Dónde entra la complejidad?");
    expect(boton("¿Dónde entra la complejidad?").getAttribute("aria-expanded")).toBe("true");
    expect(contenedor.querySelector<HTMLElement>("#explicacion-escala")?.hidden).toBe(false);
    expect(contenedor.textContent).toContain("exponencial respecto de los bits, no respecto de las PCs conocidas");
    pulsar("Solo 255 PCs conocidas");
    expect(total()).toBe("765");
    seleccionar("Escenario", "actual");
    expect(total()).toBe("3");
    seleccionar("Servicios por destino", "1");
    expect(total()).toBe("1");
    expect(simularPaquete).not.toHaveBeenCalled();
  });

  it("abre y cierra el modal real, restaura el foco y no ejecuta la simulación", () => {
    act(() => raiz.render(<StrictMode><PaginaSimulador /></StrictMode>));
    const acceso = boton("¿Qué pasa si crece la red?");
    acceso.focus();
    pulsar("¿Qué pasa si crece la red?");
    expect(contenedor.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(document.body.style.overflow).toBe("hidden");
    seleccionar("Servicios por destino", "2");
    expect(total()).toBe("506");
    act(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(contenedor.querySelector('[role="dialog"]')).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(acceso);
    pulsar("¿Qué pasa si crece la red?");
    expect(total()).toBe("253");
    pulsar("Cerrar");
    expect(contenedor.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(acceso);
    expect(simularPaquete).not.toHaveBeenCalled();
  });
});
