import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PaginaSimulador from "./PaginaSimulador";

describe("acceso a la verificación de modelos", () => {
  it("espera una definición real del AFD antes de habilitar la comparación", () => {
    const html = renderToStaticMarkup(<PaginaSimulador />);
    const boton = html.match(/<button\b[^>]*>Verificar modelo<\/button>/u)?.[0];
    expect(boton).toBeDefined();
    expect(boton).toContain("disabled");
    expect(boton).toContain('aria-haspopup="dialog"');
    expect(html).not.toContain("Los modelos son equivalentes");
    expect(html).not.toContain("Diferencia encontrada");
  });
});
