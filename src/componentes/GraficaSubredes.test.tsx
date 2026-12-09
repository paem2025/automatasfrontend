import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GraficaSubredes from "./GraficaSubredes";

function anchos(html: string) {
  return Array.from(html.matchAll(/style="width:([\d.]+)%"/g), m => Number(m[1]));
}

describe("gráfica de pruebas según cantidad de subredes", () => {
  it("muestra las tres cantidades exactas en orden y usa la misma escala lineal desde cero", () => {
    const html = renderToStaticMarkup(<GraficaSubredes prefijo={24} subredes={1} servicios={1} onSeleccionar={() => {}} />);
    const etiquetas = Array.from(html.matchAll(/<button[^>]*aria-label="([^"]+)"/g), m => m[1]);
    expect(etiquetas).toEqual(["1 subred: 253 pruebas", "50 subredes: 12.650 pruebas", "100 subredes: 25.300 pruebas"]);
    const barras = anchos(html);
    expect(barras).toHaveLength(3);
    [1 / 3, 50 / 3, 100 / 3].forEach((esperado, i) => expect(barras[i]).toBeCloseTo(esperado, 10));
    expect(html).toContain('<div class="gs-eje"><span>0</span><span>75.900 pruebas</span>');
  });

  it.each([24, 16] as const)("con /%i, las barras crecen proporcionalmente al agregar servicios sin reajustar el eje", prefijo => {
    const maximo = prefijo === 24 ? "75.900" : "19.659.900";
    for (const servicios of [1, 2, 3]) {
      const html = renderToStaticMarkup(<GraficaSubredes prefijo={prefijo} subredes={100} servicios={servicios} onSeleccionar={() => {}} />);
      expect(html).toContain(`<div class="gs-eje"><span>0</span><span>${maximo} pruebas</span>`);
      const barras = anchos(html);
      [1, 50, 100].forEach((n, i) => expect(barras[i]).toBeCloseTo(n * servicios / 3, 10));
    }
  });

  it("actualiza los rótulos según el prefijo y los servicios e identifica la fila elegida", () => {
    const html = renderToStaticMarkup(<GraficaSubredes prefijo={16} subredes={50} servicios={2} onSeleccionar={() => {}} />);
    expect(html).toContain('aria-label="1 subred: 131.066 pruebas" aria-pressed="false"');
    expect(html).toContain('aria-label="50 subredes: 6.553.300 pruebas" aria-pressed="true"');
    expect(html).toContain('aria-label="100 subredes: 13.106.600 pruebas" aria-pressed="false"');
    expect(html).toContain("En detalle");
  });
});
