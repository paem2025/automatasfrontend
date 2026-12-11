// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DefinicionAutomata } from "../tipos/simulacion";
import * as motor from "../utilidades/compararAutomatas";
import ModalEmergente from "./ModalEmergente";
import VerificacionModelo from "./VerificacionModelo";

const estados = ["q0", "q8", "qFinal", "qError"];
const alfabeto = ["DESTINO_ALCANZADO", "RETORNO_OK", "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"];
const automata: DefinicionAutomata = {
  id: "red-interaccion",
  name: "Modelo completo para comprobar la interfaz",
  states: estados,
  alphabet: alfabeto,
  initialState: "q0",
  finalStates: ["qFinal"],
  sinkState: "qError",
  transitions: estados.flatMap(from => alfabeto.map(symbol => ({
    from,
    symbol,
    to: from === "q0" && symbol === "DESTINO_ALCANZADO" ? "q8"
      : from === "q8" && symbol === "RETORNO_OK" ? "qFinal" : "qError"
  })))
};

let contenedor: HTMLDivElement;
let raiz: Root;

function boton(texto: string, dentro: ParentNode = contenedor): HTMLButtonElement {
  const encontrado = Array.from(dentro.querySelectorAll<HTMLButtonElement>("button"))
    .find(elemento => elemento.textContent?.trim() === texto);
  expect(encontrado, `No se encontró el botón «${texto}»`).toBeDefined();
  return encontrado!;
}

async function pulsar(texto: string, dentro: ParentNode = contenedor) {
  await act(async () => boton(texto, dentro).click());
}

async function seleccionar(valor: string) {
  const selector = contenedor.querySelector("select")!;
  await act(async () => {
    selector.value = valor;
    selector.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function montar(modelo: DefinicionAutomata = automata) {
  await act(async () => raiz.render(<VerificacionModelo automata={modelo} />));
}

describe("interacción con el verificador de equivalencia", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(async () => {
    await act(async () => raiz.unmount());
    contenedor.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("compara únicamente a pedido y presenta el testigo calculado por el algoritmo real", async () => {
    const comparar = vi.spyOn(motor, "compararAutomatas");
    await montar();
    expect(comparar).not.toHaveBeenCalled();
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();

    await pulsar("Comparar");
    expect(comparar).toHaveBeenCalledTimes(1);
    const calculado = comparar.mock.results[0].value as motor.ResultadoEquivalencia;
    expect(calculado.palabraTestigo).toEqual(["DESTINO_ALCANZADO", "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"]);
    expect(contenedor.querySelector(".vm-resultado h3")?.textContent).toBe("Diferencia encontrada");
    expect(contenedor.querySelector(".vm-palabra")?.textContent).toContain("DESTINO_ALCANZADO");
    expect(contenedor.querySelector(".vm-decisiones")?.textContent).toContain("A termina en qError: RECHAZAR");
    expect(contenedor.querySelector(".vm-decisiones")?.textContent).toContain("B termina en qFinal: ACEPTAR");
    expect(contenedor.querySelector(".vm-explicacion")?.textContent).toContain("no infiere direcciones IP");
  });

  it("recorre los pares en ambos sentidos y sólo presenta aceptación o rechazo al terminar la palabra", async () => {
    await montar();
    await pulsar("Comparar");
    await pulsar("Ver diferencia paso a paso");
    const recorrido = contenedor.querySelector(".vm-recorrido")!;

    expect(recorrido.textContent).toContain("Inicio · 0 de 2 símbolos leídos");
    expect(recorrido.querySelector(".vm-par")?.textContent).toContain("(q0, q0)");
    expect(boton("Anterior", recorrido).disabled).toBe(true);
    expect(recorrido.querySelectorAll(".vm-acepta, .vm-rechaza")).toHaveLength(0);
    expect(recorrido.textContent).toContain("La palabra todavía no terminó");

    await pulsar("Siguiente", recorrido);
    expect(recorrido.textContent).toContain("Paso 1 · 1 de 2 símbolos leídos");
    expect(recorrido.querySelector(".vm-lectura")?.textContent).toContain("DESTINO_ALCANZADO");
    expect(recorrido.querySelector(".vm-par")?.textContent).toContain("(q8, q8)");
    expect(recorrido.querySelectorAll(".vm-acepta, .vm-rechaza")).toHaveLength(0);

    await pulsar("Siguiente", recorrido);
    expect(recorrido.textContent).toContain("Paso 2 · 2 de 2 símbolos leídos");
    expect(recorrido.querySelector(".vm-lectura")?.textContent).toContain("GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER");
    expect(recorrido.querySelector(".vm-par")?.textContent).toContain("(qError, qFinal)");
    expect(recorrido.querySelector(".vm-rechaza")?.textContent).toBe("RECHAZAR");
    expect(recorrido.querySelector(".vm-acepta")?.textContent).toBe("ACEPTAR");
    expect(recorrido.textContent).toContain("C acepta esta palabra: demuestra una diferencia");
    expect(boton("Siguiente", recorrido).disabled).toBe(true);

    await pulsar("Anterior", recorrido);
    expect(recorrido.querySelector(".vm-par")?.textContent).toContain("(q8, q8)");
    expect(recorrido.querySelectorAll(".vm-acepta, .vm-rechaza")).toHaveLength(0);
    expect(boton("Siguiente", recorrido).disabled).toBe(false);
    await pulsar("Anterior", recorrido);
    expect(recorrido.querySelector(".vm-par")?.textContent).toContain("(q0, q0)");
  });

  it("invalida el resultado al elegir otra variante y calcula equivalencia al comparar el renombrado", async () => {
    const comparar = vi.spyOn(motor, "compararAutomatas");
    await montar();
    await pulsar("Comparar");
    await seleccionar("renombrado");
    expect(comparar).toHaveBeenCalledTimes(1);
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();
    expect(contenedor.textContent).not.toContain("Ver diferencia paso a paso");
    expect(contenedor.textContent).toContain("Todavía no se ejecutó la comprobación");

    await pulsar("Comparar");
    expect(comparar).toHaveBeenCalledTimes(2);
    expect(contenedor.querySelector(".vm-resultado h3")?.textContent).toBe("Modelos equivalentes");
    expect(contenedor.querySelector(".vm-palabra")).toBeNull();
    expect(contenedor.textContent).not.toContain("Ver diferencia paso a paso");
  });

  it("explica una estructura incompatible sin inventar la transición y permite comparar el renombrado", async () => {
    await montar({ ...automata, finalStates: [] });
    expect(boton("Comparar").disabled).toBe(true);
    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain("La variante requiere");
    expect(contenedor.querySelector(".vm-transicion")).toBeNull();
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();

    await seleccionar("renombrado");
    expect(boton("Comparar").disabled).toBe(false);
    expect(contenedor.querySelector('[role="alert"]')).toBeNull();
    await pulsar("Comparar");
    expect(contenedor.querySelector(".vm-resultado h3")?.textContent).toBe("Modelos equivalentes");
  });

  it("reinicia la comparación y cierra el detalle si cambia la definición aunque conserve el id", async () => {
    const comparar = vi.spyOn(motor, "compararAutomatas");
    await montar();
    await pulsar("Comparar");
    await pulsar("Ver diferencia paso a paso");
    expect(contenedor.querySelectorAll('[role="dialog"]')).toHaveLength(1);

    await montar({ ...automata, finalStates: ["q0", "qFinal"] });
    expect(comparar).toHaveBeenCalledTimes(1);
    expect(contenedor.querySelector(".vm-resultado")).toBeNull();
    expect(contenedor.querySelectorAll('[role="dialog"]')).toHaveLength(0);
    expect(contenedor.textContent).toContain("{q0, qFinal}");
    expect(contenedor.textContent).toContain("Todavía no se ejecutó la comprobación");
  });

  it("Escape cierra sólo el popup superior y devuelve el foco al botón que lo abrió", async () => {
    const cerrarPrincipal = vi.fn();
    await act(async () => raiz.render(
      <ModalEmergente open title="Verificar modelo" onClose={cerrarPrincipal}>
        <VerificacionModelo automata={automata} />
      </ModalEmergente>
    ));
    const abrirTeoria = boton("Por qué es una reducción");
    abrirTeoria.focus();
    await pulsar("Por qué es una reducción");
    expect(contenedor.querySelectorAll('[role="dialog"]')).toHaveLength(2);
    expect(contenedor.querySelector(".vm-formula")?.textContent).toBe("L(A) = L(B) ⇔ L(C) = ∅");
    expect(document.body.style.overflow).toBe("hidden");

    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(cerrarPrincipal).not.toHaveBeenCalled();
    expect(contenedor.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(contenedor.querySelector(".vm-teoria")).toBeNull();
    expect(document.activeElement).toBe(abrirTeoria);
    expect(document.body.style.overflow).toBe("hidden");

    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(cerrarPrincipal).toHaveBeenCalledTimes(1);
  });
});
