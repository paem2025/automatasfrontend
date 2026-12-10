import axios, { AxiosError } from "axios";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escenarioDemostracionCorrecto } from "../datos/configuracionPredeterminada";

vi.stubEnv("VITE_USE_MOCK", "false");
const { simularPaquete } = await import("./apiSimulacion");
const solicitud = escenarioDemostracionCorrecto;
const mensajeEspera = "El servidor no respondió en 10 segundos. Revisá la conexión y volvé a intentar la simulación.";
afterAll(() => vi.unstubAllEnvs());

describe("tiempo máximo de espera de la simulación HTTP", () => {
  beforeEach(() => {
    vi.spyOn(axios, "post").mockResolvedValue({ data: { delivered: true } });
  });

  afterEach(() => vi.restoreAllMocks());

  it("limita a 10 segundos la llamada principal aunque no reciba señal de cancelación", async () => {
    const respuesta = await simularPaquete(solicitud);
    expect(axios.post).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/\/api\/simulate$/u), solicitud,
      { signal: undefined, timeout: 10_000 }
    );
    expect(respuesta.delivered).toBe(true);
  });

  it("conserva la cancelación externa y el mismo límite de espera", async () => {
    const controlador = new AbortController();
    await simularPaquete(solicitud, controlador.signal);
    expect(axios.post).toHaveBeenCalledWith(expect.any(String), solicitud, {
      signal: controlador.signal,
      timeout: 10_000
    });
  });

  it.each(["ECONNABORTED", "ETIMEDOUT"])("explica el vencimiento %s y permite reintentar", async codigo => {
    const causa = new AxiosError("timeout of 10000ms exceeded", codigo);
    vi.mocked(axios.post).mockRejectedValueOnce(causa);
    await expect(simularPaquete(solicitud)).rejects.toMatchObject({ message: mensajeEspera, cause: causa });
    await expect(simularPaquete(solicitud)).resolves.toMatchObject({ delivered: true });
    expect(axios.post).toHaveBeenCalledTimes(2);
  });

  it("no envía una petición si la señal ya estaba cancelada", async () => {
    const controlador = new AbortController();
    const causa = new Error("Cancelada por el usuario");
    controlador.abort(causa);
    await expect(simularPaquete(solicitud, controlador.signal)).rejects.toBe(causa);
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("no confunde una cancelación externa con un tiempo de espera agotado", async () => {
    const controlador = new AbortController();
    const causa = new Error("La operación fue cancelada");
    vi.mocked(axios.post).mockImplementationOnce(async () => {
      controlador.abort(causa);
      throw new AxiosError("canceled", "ERR_CANCELED");
    });
    await expect(simularPaquete(solicitud, controlador.signal)).rejects.toBe(causa);
  });

  it("conserva los errores de conexión y no los presenta como una falla del AFD", async () => {
    vi.mocked(axios.post).mockRejectedValueOnce(new AxiosError("Network Error", "ERR_NETWORK"));
    await expect(simularPaquete(solicitud)).rejects.toThrow("Network Error");
  });
});
