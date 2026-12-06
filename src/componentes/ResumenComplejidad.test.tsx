import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DefinicionAutomata } from "../tipos/simulacion";
import { analizarDecidibilidad } from "../utilidades/analizarDecidibilidad";
import AnalisisDecidibilidad from "./AnalisisDecidibilidad";
import { ResumenComplejidad } from "./ResumenComplejidad";

const automata: DefinicionAutomata = {
  id: "red-minima",
  name: "AFD de red reducido",
  states: ["q0", "q1", "qFinal", "qError"],
  alphabet: ["IP_OK", "RETORNO_OK"],
  initialState: "q0",
  finalStates: ["qFinal"],
  transitions: [
    { from: "q0", symbol: "IP_OK", to: "q1" },
    { from: "q0", symbol: "RETORNO_OK", to: "qError" },
    { from: "q1", symbol: "RETORNO_OK", to: "qFinal" },
    { from: "q1", symbol: "IP_OK", to: "qError" },
    { from: "qFinal", symbol: "IP_OK", to: "qError" },
    { from: "qFinal", symbol: "RETORNO_OK", to: "qError" },
    { from: "qError", symbol: "IP_OK", to: "qError" },
    { from: "qError", symbol: "RETORNO_OK", to: "qError" }
  ]
};

describe("resumen de complejidad", () => {
  it("ofrece el análisis desde la pantalla principal sin adelantar las fórmulas", () => {
    const html = renderToStaticMarkup(<AnalisisDecidibilidad automata={automata} traza={[]} />);
    expect(html).toContain("Ver análisis de complejidad");
    expect(html).not.toMatch(/O\s*\(/);
  });

  it.each([
    { caso: "aceptación", palabra: ["IP_OK", "RETORNO_OK"], estado: "qFinal", decision: "ACEPTAR", comparaciones: 4 },
    { caso: "rechazo", palabra: ["IP_OK", "IP_OK"], estado: "qError", decision: "RECHAZAR", comparaciones: 5 },
    { caso: "palabra incompleta", palabra: ["IP_OK"], estado: "q1", decision: "RECHAZAR", comparaciones: 1 },
    { caso: "palabra vacía", palabra: [], estado: "q0", decision: "RECHAZAR", comparaciones: 0 }
  ])("explica el resultado de $caso sin adelantar las fórmulas", ({ palabra, estado, decision, comparaciones }) => {
    const analisis = analizarDecidibilidad(automata, palabra);
    const html = renderToStaticMarkup(<ResumenComplejidad analisis={analisis} mostrarFormulas={() => {}} />);
    const texto = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(texto).toContain("¿Cuánto trabajo llevó leer la palabra?");
    expect(texto).toContain(estado);
    expect(texto).toContain(decision);
    expect(texto).toContain(`${palabra.length} ${palabra.length === 1 ? "paso" : "pasos"}`);
    expect(texto).toContain(`${comparaciones} ${comparaciones === 1 ? "comparación" : "comparaciones"}`);
    expect(texto).toContain(`${palabra.length} ${palabra.length === 1 ? "consulta" : "consultas"}`);
    expect(texto).toContain("8 reglas");
    expect(html).toMatch(/<button\b[^>]*>Ver fórmulas y detalles<\/button>/);
    expect(texto).not.toMatch(/O\s*\(|n\s*[·×]\s*m|\|[QΣδ]\|/);
  });
});
