import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PaginaSimulador from "./PaginaSimulador";
import ProyeccionEscala, { CuentaDePruebas } from "./ProyeccionEscala";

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
    expect(html).toContain(">Ver un ejemplo con 10 subredes</button>");
  });

  it("desglosa los destinos, las pruebas por servicio y la conversión del tiempo del ejemplo guiado", () => {
    const texto = renderToStaticMarkup(<CuentaDePruebas escenario="ipv4-10x255" servicios={2} />).replace(/<[^>]+>/g, " ");
    const plano = texto.replace(/\s+/g, " ").trim();
    expect(plano).toContain("10 subredes × 255 PCs por subred = 2.550 destinos");
    expect(plano).toContain("HTTPS (TCP/443) : 2.550 pruebas");
    expect(plano).toContain("DNS (UDP/53) : 2.550 pruebas");
    expect(plano).toContain("2.550 PCs × 2 servicios = 5.100 pruebas");
    expect(plano).toContain("5.100 × 0,1 s = 510 s (8 min 30 s)");
    expect(plano).toContain("No es un tiempo medido");
  });

  it("un barrido de la /64 cuenta direcciones candidatas, no PCs instaladas", () => {
    const html = renderToStaticMarkup(<CuentaDePruebas escenario="ipv6-64" servicios={2} />);
    expect(html).toContain("2⁶⁴ = 18.446.744.073.709.551.616 direcciones");
    expect(html).toContain("incluso para direcciones sin equipo");
    expect(html).toContain("≈ 116,9 mil millones de años");
    expect(html).toMatch(/data-testid="pruebas-proyectadas"[^>]*>36\.893\.488\.147\.419\.103\.232</u);
  });
});
