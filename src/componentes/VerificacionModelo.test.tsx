import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DefinicionAutomata } from "../tipos/simulacion";
import { compararAutomatas } from "../utilidades/compararAutomatas";
import VerificacionModelo from "./VerificacionModelo";

vi.mock("../utilidades/compararAutomatas", () => ({ compararAutomatas: vi.fn() }));

const automata: DefinicionAutomata = {
  id: "red",
  name: "AFD de red",
  states: ["q0", "q8", "qFinal", "qError"],
  alphabet: ["DESTINO_ALCANZADO", "RETORNO_OK", "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER"],
  initialState: "q0",
  finalStates: ["qFinal"],
  sinkState: "qError",
  transitions: [
    { from: "q0", symbol: "DESTINO_ALCANZADO", to: "q8" },
    { from: "q8", symbol: "RETORNO_OK", to: "qFinal" },
    { from: "q8", symbol: "GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER", to: "qError" }
  ]
};

describe("presentación de la verificación del modelo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("no ejecuta la comparación ni muestra una decisión al abrir", () => {
    const html = renderToStaticMarkup(<VerificacionModelo automata={automata} />);
    expect(compararAutomatas).not.toHaveBeenCalled();
    expect(html).toContain(">Comparar</button>");
    expect(html).toContain("Todavía no se ejecutó la comprobación");
    expect(html).not.toContain("Diferencia encontrada");
    expect(html).not.toContain("Modelos equivalentes");
    expect(html).not.toContain("Ver diferencia paso a paso");
  });

  it("explica el cambio y ofrece la reducción sin alterar el modelo actual", () => {
    const antes = structuredClone(automata);
    const html = renderToStaticMarkup(<VerificacionModelo automata={automata} />);
    expect(html).toContain("Q, Σ y F se conservan.");
    expect(html).toContain("δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qError");
    expect(html).toContain("δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qFinal");
    expect(html).toContain("no describe un defecto del modelo actual");
    expect(html).toContain("Cambiar sólo los nombres de los estados");
    expect(html).toContain(">Por qué es una reducción</button>");
    expect(html).toContain("no se vuelve a simular la red");
    expect(html).not.toContain("Costo");
    expect(automata).toEqual(antes);
  });
});
