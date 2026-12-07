import { describe, expect, it, vi } from "vitest";
import { escenarioDemostracionCorrecto as base } from "../datos/configuracionPredeterminada";
import type { DestinoVerificacion } from "./verificarDestinos";
import { verificarDestinos } from "./verificarDestinos";

const destinos: DestinoVerificacion[] = ["A", "B", "C"].map((letra, i) => ({
  nombre: `PC-${letra}`,
  pc2: { ...base.pc2, ip: `10.0.0.${20 + i}` },
  estadoServicio: "AVAILABLE"
}));
const ok = { networkAccepted: true, protocolAccepted: true, reason: "PC2 alcanzada." };

describe("verificador de destinos", () => {
  it("comprueba en orden todos los destinos con la PC1, el router y el servicio comunes", async () => {
    const simular = vi.fn().mockResolvedValue(ok);
    const resultado = await verificarDestinos(base, destinos, simular);
    expect(resultado.decision).toBe("todos_cumplen");
    expect(resultado.evaluados).toBe(3);
    expect(resultado.filas.map(f => f.estado)).toEqual(["cumple", "cumple", "cumple"]);
    expect(simular.mock.calls.map(([s]) => s)).toEqual(destinos.map(d => ({
      ...base, pc2: d.pc2, packet: { ...base.packet, destinationService: d.estadoServicio }
    })));
    expect(resultado.filas[1].motivo).toBe("PC-B alcanzada.");
  });

  it("mantiene la red aceptada separada del rechazo de protocolo y omite las PC siguientes", async () => {
    const b: DestinoVerificacion = { ...destinos[1], estadoServicio: "TCP_PORT_CLOSED" };
    const simular = vi.fn().mockResolvedValueOnce(ok).mockResolvedValueOnce({
      networkAccepted: true, protocolAccepted: false, reason: "PC2 respondió TCP RST en el puerto 443."
    });
    const r = await verificarDestinos(base, [destinos[0], b, destinos[2]], simular);
    expect(r.decision).toBe("hay_fallo");
    expect(r.evaluados).toBe(2);
    expect(r.filas.map(f => f.estado)).toEqual(["cumple", "fallo_protocolo", "no_evaluado"]);
    expect(r.filas[1].motivo).toBe("PC-B respondió TCP RST en el puerto 443.");
    expect(simular.mock.calls[1][0].packet).toEqual({ ...base.packet, destinationService: "TCP_PORT_CLOSED" });
    expect(simular).toHaveBeenCalledTimes(2);
  });

  it("identifica la red como causa primaria si también quedó sin aceptar el protocolo", async () => {
    const motivo = "La puerta de enlace de PC2 no corresponde al router.";
    const simular = vi.fn().mockResolvedValue({ networkAccepted: false, protocolAccepted: false, reason: motivo });
    const r = await verificarDestinos(base, destinos, simular);
    expect(r.decision).toBe("hay_fallo");
    expect(r.evaluados).toBe(1);
    expect(r.filas.map(f => f.estado)).toEqual(["fallo_red", "no_evaluado", "no_evaluado"]);
    expect(r.filas[0].motivo).toContain("PC-A");
    expect(simular).toHaveBeenCalledTimes(1);
  });

  it("un error de API es inconcluso, no un rechazo por red o protocolo", async () => {
    const simular = vi.fn().mockResolvedValueOnce(ok).mockRejectedValueOnce(new Error("Servicio no disponible"));
    const r = await verificarDestinos(base, destinos, simular);
    expect(r.decision).toBe("inconcluso");
    expect(r.evaluados).toBe(1);
    expect(r.filas.map(f => f.estado)).toEqual(["cumple", "sin_respuesta", "no_evaluado"]);
    expect(r.filas[1].motivo).toBe("Servicio no disponible");
    expect(simular).toHaveBeenCalledTimes(2);
  });

  it("sin destinos no intenta simular ni afirma que se verificaron equipos", async () => {
    const simular = vi.fn();
    expect(await verificarDestinos(base, [], simular)).toEqual({ decision: "inconcluso", evaluados: 0, filas: [] });
    expect(simular).not.toHaveBeenCalled();
  });

  it("al cancelar una corrida no solicita el siguiente destino ni interpreta la cancelación como fallo", async () => {
    const control = new AbortController();
    const simular = vi.fn().mockImplementation(async (_solicitud, signal) => {
      expect(signal).toBe(control.signal);
      control.abort();
      return ok;
    });
    await expect(verificarDestinos(base, destinos, simular, { signal: control.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(simular).toHaveBeenCalledTimes(1);
  });
});
