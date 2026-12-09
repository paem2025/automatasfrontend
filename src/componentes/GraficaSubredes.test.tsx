import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GraficaSubredes from "./GraficaSubredes";

describe("gráfica de pruebas según cantidad de subredes", () => {
  it("muestra las tres cantidades exactas en orden y usa la misma escala lineal desde cero", () => {
    const html = renderToStaticMarkup(<GraficaSubredes prefijo={24} subredes={1} servicios={1} onSeleccionar={() => {}} />);
    const etiquetas = Array.from(html.matchAll(/<button[^>]*aria-label="([^"]+)"/g), m => m[1]);
    expect(etiquetas).toEqual(["1 subred: 253 pruebas", "50 subredes: 12.650 pruebas", "100 subredes: 25.300 pruebas"]);
    expect(Array.from(html.matchAll(/style="width:(\d+)%"/g), m => m[1])).toEqual(["1", "50", "100"]);
    expect(html).toContain("Escala lineal de 0 a 25.300 pruebas");
  });

  it("actualiza los rótulos y el máximo según el prefijo y los servicios, e identifica la fila elegida", () => {
    const html = renderToStaticMarkup(<GraficaSubredes prefijo={16} subredes={50} servicios={2} onSeleccionar={() => {}} />);
    expect(html).toContain('aria-label="1 subred: 131.066 pruebas" aria-pressed="false"');
    expect(html).toContain('aria-label="50 subredes: 6.553.300 pruebas" aria-pressed="true"');
    expect(html).toContain('aria-label="100 subredes: 13.106.600 pruebas" aria-pressed="false"');
    expect(html).toContain("Escala lineal de 0 a 13.106.600 pruebas");
    expect(html).toContain("En detalle");
  });
});
