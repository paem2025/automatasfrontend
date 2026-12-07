import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { escenarioDemostracionCorrecto } from "../datos/configuracionPredeterminada";
import VerificadorDestinos from "./VerificadorDestinos";

describe("pantalla inicial del verificador", () => {
  it("ofrece los ejemplos y deja las PCs pendientes hasta que el usuario verifique", () => {
    const html = renderToStaticMarkup(<VerificadorDestinos configuracion={escenarioDemostracionCorrecto} />);
    expect(html).toContain("HTTPS");
    expect(html).toContain("Error de red en PC-B");
    expect(html).toContain("Error de protocolo en PC-B");
    expect(html).toContain("Verificar destinos");
    expect(html.match(/>Pendiente</g)).toHaveLength(3);
    expect(html).not.toContain("Sí: todos los destinos cumplen.");
  });
});
