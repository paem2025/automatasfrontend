import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PaginaSimulador from "./PaginaSimulador";
import ProyeccionEscala from "./ProyeccionEscala";

describe("proyección de escala en el simulador", () => {
  it("ofrece un acceso habilitado antes de simular, sin reemplazar al verificador", () => {
    const html = renderToStaticMarkup(<PaginaSimulador />);
    expect(html).toContain(">Verificador de destinos</button>");
    const acceso = html.match(/<button\b[^>]*>¿Qué pasa si crece la red\?<\/button>/u)?.[0];
    expect(acceso).toBeDefined();
    expect(acceso).not.toContain("disabled");
    expect(html).not.toContain('data-testid="pruebas-proyectadas"');
  });

  it("comienza con un destino y una prueba; ofrece PCs conocidas y el espacio completo de una /64 por separado", () => {
    const html = renderToStaticMarkup(<ProyeccionEscala />);
    expect(html).toMatch(/data-testid="pruebas-proyectadas"[^>]*>1<\//u);
    for (const valor of ["actual", "ipv4-255", "ipv4-10x255", "ipv4-16", "ipv4-8", "ipv6-conocidas", "ipv6-64"]) {
      expect(html).toContain(`<option value="${valor}"`);
    }
    expect(html).toContain("Servicios por destino");
    expect(html).toContain("HTTPS");
    expect(html).toContain("DNS");
  });
});
