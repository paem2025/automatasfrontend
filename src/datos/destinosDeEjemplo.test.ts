import { describe, expect, it } from "vitest";
import { escenarioDemostracionCorrecto } from "./configuracionPredeterminada";
import { crearDestinosDeEjemplo, nuevoDestino } from "./destinosDeEjemplo";

describe("destinos configurables del verificador", () => {
  it("prepara tres IP únicas en la LAN de destino sin cambiar la topología ni PC2", () => {
    const base = structuredClone(escenarioDemostracionCorrecto);
    const lista = crearDestinosDeEjemplo(base, "actual");
    expect(lista.map(d => [d.nombre, d.pc2.ip])).toEqual([
      ["PC-A", "10.0.0.20"], ["PC-B", "10.0.0.21"], ["PC-C", "10.0.0.22"]
    ]);
    lista[0].pc2.ip = "10.0.0.99";
    expect(base).toEqual(escenarioDemostracionCorrecto);
  });

  it("cambia solamente el gateway o solamente el servicio del segundo destino", () => {
    const base = escenarioDemostracionCorrecto;
    const disponibles = crearDestinosDeEjemplo(base, "disponibles");
    const red = crearDestinosDeEjemplo(base, "red");
    const protocolo = crearDestinosDeEjemplo(base, "protocolo");
    expect(red[0]).toEqual(disponibles[0]);
    expect(red[2]).toEqual(disponibles[2]);
    expect(red[1].pc2.gateway).not.toBe(base.router.eth1.ip);
    red[1].pc2.gateway = base.router.eth1.ip;
    expect(red).toEqual(disponibles);
    expect(protocolo[1].estadoServicio).toBe("TCP_PORT_CLOSED");
    protocolo[1].estadoServicio = "AVAILABLE";
    expect(protocolo).toEqual(disponibles);
  });

  it("no sugiere direcciones adicionales cuando solo hay lugar para router y PC en un /30", () => {
    const base = structuredClone(escenarioDemostracionCorrecto);
    base.router.eth1 = { ip: "172.16.2.5", mask: "255.255.255.252" };
    base.pc2 = { ip: "172.16.2.6", mask: base.router.eth1.mask, gateway: base.router.eth1.ip };
    const lista = crearDestinosDeEjemplo(base, "disponibles");
    expect(lista.map(d => d.pc2.ip)).toEqual(["172.16.2.6"]);
    expect(nuevoDestino(base, lista).pc2.ip).toBe("");
  });
});
