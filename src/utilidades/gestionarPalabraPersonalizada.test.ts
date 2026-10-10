import { describe, expect, it } from "vitest";
import {
  estadoInicialPalabraPersonalizada,
  gestionarPalabraPersonalizada
} from "./gestionarPalabraPersonalizada";

describe("gestionarPalabraPersonalizada", () => {
  it("inicia sin enviar automaticamente la palabra vacia al decisor", () => {
    expect(estadoInicialPalabraPersonalizada.palabraEnEdicion).toEqual([]);
    expect(estadoInicialPalabraPersonalizada.palabraAnalizada).toBeNull();
    expect(estadoInicialPalabraPersonalizada.resultadoDesactualizado).toBe(false);
  });

  it("permite agregar simbolos sin ejecutar automaticamente el analisis", () => {
    const estado = gestionarPalabraPersonalizada(
      estadoInicialPalabraPersonalizada,
      { tipo: "AGREGAR_SIMBOLO", simbolo: "IP_OK" }
    );

    expect(estado.palabraEnEdicion).toEqual(["IP_OK"]);
    expect(estado.palabraAnalizada).toBeNull();
  });

  it("envia una copia de la palabra al presionar analizar", () => {
    const estadoEditado = gestionarPalabraPersonalizada(
      estadoInicialPalabraPersonalizada,
      { tipo: "AGREGAR_SIMBOLO", simbolo: "IP_OK" }
    );
    const estadoAnalizado = gestionarPalabraPersonalizada(
      estadoEditado,
      { tipo: "ANALIZAR" }
    );

    expect(estadoAnalizado.palabraAnalizada).toEqual(["IP_OK"]);
    expect(estadoAnalizado.palabraAnalizada).not.toBe(estadoAnalizado.palabraEnEdicion);
    expect(estadoAnalizado.resultadoDesactualizado).toBe(false);
  });

  it("permite enviar epsilon explicitamente al decisor", () => {
    const estado = gestionarPalabraPersonalizada(
      estadoInicialPalabraPersonalizada,
      { tipo: "ANALIZAR" }
    );

    expect(estado.palabraAnalizada).toEqual([]);
  });

  it("invalida el resultado anterior cuando la palabra vuelve a modificarse", () => {
    const estadoAnalizado = gestionarPalabraPersonalizada(
      gestionarPalabraPersonalizada(
        estadoInicialPalabraPersonalizada,
        { tipo: "AGREGAR_SIMBOLO", simbolo: "IP_OK" }
      ),
      { tipo: "ANALIZAR" }
    );
    const estadoModificado = gestionarPalabraPersonalizada(
      estadoAnalizado,
      { tipo: "AGREGAR_SIMBOLO", simbolo: "RUTA_OK" }
    );

    expect(estadoModificado.palabraEnEdicion).toEqual(["IP_OK", "RUTA_OK"]);
    expect(estadoModificado.palabraAnalizada).toBeNull();
    expect(estadoModificado.resultadoDesactualizado).toBe(true);
  });
});
