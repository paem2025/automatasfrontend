import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PaginaSimulador from "./PaginaSimulador";
import ProyeccionEscala, { CuentaDePruebas } from "./ProyeccionEscala";
import RecorridoSubredes from "./RecorridoSubredes";

describe("proyección de escala en el simulador", () => {
  it("conserva la simulación individual y la proyección, sin el acceso a la verificación por lotes", () => {
    const html = renderToStaticMarkup(<PaginaSimulador />);
    expect(html).not.toContain("Verificador de destinos");
    expect(html).toContain(">Simular paquete</button>");
    const acceso = html.match(/<button\b[^>]*>¿Qué pasa si crece la red\?<\/button>/u)?.[0];
    expect(acceso).toBeDefined();
    expect(acceso).not.toContain("disabled");
    expect(html).not.toContain('data-testid="pruebas-proyectadas"');
  });

  it("comienza con una /24, mantiene la topología original y tiene una sola entrada para comparar IPv6", () => {
    const html = renderToStaticMarkup(<ProyeccionEscala />);
    expect(html).toMatch(/data-testid="pruebas-proyectadas"[^>]*>253<\//u);
    for (const valor of ["actual", "ipv4-255", "ipv4-10x255", "ipv4-8", "ipv6"]) {
      expect(html).toContain(`<option value="${valor}"`);
    }
    expect(html).not.toContain('<option value="ipv4-16"');
    expect(html).toContain("Servicios por destino");
    expect(html).toContain("HTTPS");
    expect(html).toContain("DNS");
    expect(html).toContain("¿Qué pasa al sumar subredes?");
    expect(html).toContain("Paso 1 de 6");
  });

  it.each(["506", "25.300", "50.600", "131.066", "6.553.300", "13.106.600"].map((total, paso) => ({ paso, total })))(
    "expone el paso $paso del recorrido con dos servicios y su total $total", ({ paso, total }) => {
      const html = renderToStaticMarkup(<RecorridoSubredes paso={paso} servicios={2} msPorPrueba={100} onCambiarPaso={() => {}} />);
      expect(html).toContain(`Paso ${paso + 1} de 6`);
      expect(html).toContain(`data-testid="pruebas-proyectadas">${total}</span>`);
      expect(html).toContain("solo cambiás la máscara");
      expect(html.includes("Empezar /16 con 1 subred")).toBe(paso === 2);
      expect(/<button[^>]* disabled=""[^>]*>Anterior<\/button>/u.test(html)).toBe(paso === 0);
      expect(/<button[^>]* disabled=""[^>]*>Siguiente<\/button>/u.test(html)).toBe(paso === 5);
    }
  );

  it("desglosa los destinos, las pruebas por servicio y la conversión del tiempo del ejemplo guiado", () => {
    const texto = renderToStaticMarkup(<CuentaDePruebas escenario="ipv4-10x255" servicios={2} />).replace(/<[^>]+>/g, " ");
    const plano = texto.replace(/\s+/g, " ").trim();
    expect(plano).toContain("10 subredes × 255 PCs por subred = 2.550 destinos");
    expect(plano).toContain("Por PC: 2 pruebas");
    expect(plano).toContain("1 de HTTPS (TCP/443)");
    expect(plano).toContain("1 de DNS (UDP/53)");
    expect(plano).toContain("2.550 PCs × 2 servicios = 5.100 pruebas");
    expect(plano).toContain("5.100 × 0,1 s = 510 s (8 min 30 s)");
    expect(plano).toContain("No es un tiempo medido");
  });

  it("un barrido de la /64 cuenta direcciones candidatas, no PCs instaladas", () => {
    const html = renderToStaticMarkup(<CuentaDePruebas escenario="ipv6-64" servicios={2} />);
    expect(html).toContain("2⁶⁴ = 18.446.744.073.709.551.616 direcciones");
    expect(html).toContain("no tiene una PC asignada");
    expect(html).toContain("Son intentos, no respuestas exitosas");
    expect(html).toContain("≈ 116,9 mil millones de años");
    expect(html).toMatch(/data-testid="pruebas-proyectadas"[^>]*>36\.893\.488\.147\.419\.103\.232</u);
  });
});
