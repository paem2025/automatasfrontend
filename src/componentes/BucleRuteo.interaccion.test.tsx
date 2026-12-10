// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BucleRuteo from "./BucleRuteo";

let contenedor: HTMLDivElement;
let raiz: Root;

function boton(texto: string): HTMLButtonElement {
  const encontrado = Array.from(contenedor.querySelectorAll("button"))
    .find(elemento => elemento.textContent?.trim() === texto);
  expect(encontrado, `Falta el botón «${texto}»`).toBeDefined();
  return encontrado!;
}

async function pulsar(texto: string) {
  await act(async () => boton(texto).click());
}

async function marcar(texto: string) {
  const etiqueta = Array.from(contenedor.querySelectorAll("label"))
    .find(elemento => elemento.textContent?.trim() === texto);
  expect(etiqueta).toBeDefined();
  await act(async () => etiqueta!.querySelector<HTMLInputElement>("input")!.click());
}

async function cambiarTtl(ttl: number) {
  const control = contenedor.querySelector<HTMLInputElement>('input[type="range"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(control, String(ttl));
    control.dispatchEvent(new Event("input", { bubbles: true }));
    control.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function velocidad(ms: number) {
  const control = contenedor.querySelector("select")!;
  await act(async () => {
    control.value = String(ms);
    control.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function contador(nombre: string): number {
  const campo = Array.from(contenedor.querySelectorAll(".mt-contadores > div"))
    .find(elemento => elemento.querySelector("span")?.textContent === nombre);
  return Number(campo?.querySelector("strong")?.textContent);
}

function estadoVisual(): string {
  return contenedor.querySelector('[role="img"]')!.getAttribute("aria-label")!;
}

function resultado(): string {
  return contenedor.querySelector(".mt-veredicto")!.textContent!;
}

async function avanzarReloj(ms = 500, veces = 1) {
  for (let i = 0; i < veces; i++) {
    await act(async () => vi.advanceTimersByTime(ms));
  }
}

describe("bucle de rutas: interacción real bajo StrictMode", () => {
  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers();
    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
    await act(async () => raiz.render(<StrictMode><BucleRuteo /></StrictMode>));
  });

  afterEach(async () => {
    await act(async () => raiz.unmount());
    expect(vi.getTimerCount()).toBe(0);
    contenedor.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("no inicia solo ni presenta una decisión antes de avanzar; delimita el alcance teórico", () => {
    expect(estadoVisual()).toBe("Paquete en PC1, paso 0");
    expect(resultado()).toBe("Listo para iniciar");
    expect(contador("Saltos")).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(contenedor.textContent).toContain("decidible con y sin TTL");
    expect(contenedor.textContent).toContain("Sin TTL es un supuesto didáctico");
    expect(contenedor.textContent).not.toContain("TTL vuelve decidible");
    expect(contenedor.textContent).not.toContain("diagonalización");
  });

  it("el observador detecta el ciclo en tres pasos exactos y detiene el temporizador", async () => {
    await marcar("Detectar configuraciones repetidas");
    await pulsar("Enviar paquete");
    expect(boton("Un paso").disabled).toBe(true);
    await avanzarReloj(500, 3);
    expect(estadoVisual()).toBe("Paquete en R1, paso 3");
    expect(contador("Saltos")).toBe(3);
    expect(contador("Vueltas R1↔R2")).toBe(1);
    expect(resultado()).toBe("Ciclo demostrado: se repitió una configuración");
    expect(contenedor.textContent).toContain("ya había aparecido en el paso 1");
    expect(boton("Ejecución finalizada").disabled).toBe(true);
    expect(boton("Un paso").disabled).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    await avanzarReloj(10000);
    expect(contador("Saltos")).toBe(3);
  });

  it("pausa, continúa y cambia velocidad sin saltarse ni retroceder pasos", async () => {
    await pulsar("Enviar paquete");
    await avanzarReloj();
    expect(estadoVisual()).toBe("Paquete en R1, paso 1");
    await pulsar("Pausar");
    expect(resultado()).toBe("En pausa");
    await avanzarReloj(10000);
    expect(contador("Saltos")).toBe(1);
    await velocidad(180);
    expect(vi.getTimerCount()).toBe(0);
    await pulsar("Continuar");
    await avanzarReloj(179);
    expect(contador("Saltos")).toBe(1);
    await avanzarReloj(1);
    expect(contador("Saltos")).toBe(2);
    await velocidad(900);
    await avanzarReloj(899);
    expect(contador("Saltos")).toBe(2);
    await avanzarReloj(1);
    expect(contador("Saltos")).toBe(3);
    await pulsar("Pausar");
    await pulsar("Un paso");
    expect(contador("Saltos")).toBe(4);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("reinicia al cambiar ruta, TTL u observador y cancela la animación anterior", async () => {
    await pulsar("Enviar paquete");
    await avanzarReloj(500, 2);
    await pulsar("Ruta correcta");
    expect(estadoVisual()).toBe("Paquete en PC1, paso 0");
    expect(boton("Ruta correcta").getAttribute("aria-pressed")).toBe("true");
    expect(vi.getTimerCount()).toBe(0);
    await pulsar("Un paso");
    await marcar("Usar TTL");
    expect(estadoVisual()).toBe("Paquete en PC1, paso 0");
    expect(contador("TTL")).toBe(8);
    await pulsar("Enviar paquete");
    await avanzarReloj();
    await cambiarTtl(3);
    expect(contador("TTL")).toBe(3);
    expect(contador("Saltos")).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    await pulsar("Un paso");
    await marcar("Detectar configuraciones repetidas");
    expect(estadoVisual()).toBe("Paquete en PC1, paso 0");
    await pulsar("Un paso");
    await pulsar("Reiniciar");
    expect(estadoVisual()).toBe("Paquete en PC1, paso 0");
    expect(contador("TTL")).toBe(3);
    expect(contenedor.querySelectorAll(".mt-bitacora li")).toHaveLength(0);
  });

  it("TTL 2 descarta en R2 sin inventar un salto; TTL 3 entrega por la misma ruta correcta", async () => {
    await pulsar("Ruta correcta");
    await marcar("Usar TTL");
    await cambiarTtl(2);
    await pulsar("Un paso");
    expect(contador("TTL")).toBe(2);
    await pulsar("Un paso");
    expect(contador("TTL")).toBe(1);
    await pulsar("Un paso");
    expect(resultado()).toBe("Descartado en el router: TTL agotado");
    expect(estadoVisual()).toBe("Paquete en R2, paso 3");
    expect(contador("Saltos")).toBe(2);
    expect(contador("TTL")).toBe(0);
    expect(contenedor.querySelector(".mt-bitacora li")?.textContent).toBe("Paso 3: descarte en R2 (TTL 0)");
    expect(contenedor.textContent).toContain("Agotar el TTL no demuestra un ciclo");

    await cambiarTtl(3);
    await pulsar("Enviar paquete");
    await avanzarReloj(500, 3);
    expect(resultado()).toBe("Entregado a PC2");
    expect(contador("Saltos")).toBe(3);
    expect(contador("TTL")).toBe(1);
  });

  it("el historial visible queda acotado pero las vueltas no se pierden y pausar no decide el problema", async () => {
    await pulsar("Enviar paquete");
    await avanzarReloj(500, 20);
    expect(contador("Saltos")).toBe(20);
    expect(contador("Vueltas R1↔R2")).toBe(9);
    expect(contenedor.querySelectorAll(".mt-bitacora li")).toHaveLength(7);
    expect(resultado()).toContain("Ciclo sin observador");
    expect(resultado()).not.toContain("indecidible");
    await pulsar("Pausar");
    await avanzarReloj(10000);
    expect(contador("Saltos")).toBe(20);
    expect(resultado()).toBe("En pausa");
    expect(boton("Continuar").disabled).toBe(false);
    await marcar("Detectar configuraciones repetidas");
    expect(contador("Saltos")).toBe(0);
    await pulsar("Enviar paquete");
    await avanzarReloj(500, 3);
    expect(resultado()).toContain("Ciclo demostrado");
  });

  it("volver al router con menos TTL no dispara el observador y las vueltas se cuentan también con TTL", async () => {
    await marcar("Usar TTL");
    await marcar("Detectar configuraciones repetidas");
    await pulsar("Enviar paquete");
    await avanzarReloj(500, 3);
    expect(resultado()).toBe("En curso");
    expect(contador("Vueltas R1↔R2")).toBe(1);
    await avanzarReloj(500, 6);
    expect(resultado()).toBe("Descartado en el router: TTL agotado");
    expect(contador("Saltos")).toBe(8);
    expect(contador("Vueltas R1↔R2")).toBe(3);
    expect(estadoVisual()).toBe("Paquete en R2, paso 9");
    expect(vi.getTimerCount()).toBe(0);
  });
});
