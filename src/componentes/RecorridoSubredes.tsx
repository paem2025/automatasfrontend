import {
  cantidadesSubredes, prefijosComparacion, proyectarSubredes,
  formatearCantidad, formatearDuracion, formatearSegundos, type PrefijoComparacion, type CantidadSubredes
} from "../utilidades/proyectarEscala";
import GraficaSubredes from "./GraficaSubredes";

const pasos = prefijosComparacion.flatMap(prefijo => cantidadesSubredes.map(subredes => ({ prefijo, subredes })));

interface Propiedades {
  paso: number;
  servicios: number;
  msPorPrueba: number;
  onCambiarPaso: (paso: number) => void;
}

export default function RecorridoSubredes({ paso, servicios, msPorPrueba, onCambiarPaso }: Propiedades) {
  const { prefijo, subredes } = pasos[paso];
  const { direccionesPorSubred, pcsPorSubred, destinos, pruebas, milisegundos } = proyectarSubredes(prefijo, subredes, servicios, msPorPrueba);
  const [total24, total16] = prefijosComparacion.map(p => p === prefijo
    ? pruebas : proyectarSubredes(p, subredes, servicios, msPorPrueba).pruebas);
  const rotuloSubredes = subredes === 1 ? "1 subred" : `${subredes} subredes`;

  function irA(nuevoPrefijo: PrefijoComparacion, nuevaCantidad: CantidadSubredes) {
    onCambiarPaso(pasos.findIndex(p => p.prefijo === nuevoPrefijo && p.subredes === nuevaCantidad));
  }

  return (
    <section className="pe-recorrido" aria-label="Comparación de subredes IPv4">
      <div className="pe-guia">
        <div className="pe-prefijos" role="group" aria-label="Prefijo de cada subred">
          {prefijosComparacion.map(p => <button className="hub-button" key={p} type="button"
            aria-pressed={p === prefijo} onClick={() => irA(p, subredes)}>/{p}</button>)}
        </div>
        <nav className="pe-navegacion" aria-label="Pasos del ejemplo">
          <button type="button" className="hub-button" disabled={paso === 0} onClick={() => onCambiarPaso(paso - 1)}>Anterior</button>
          <span>Paso {paso + 1} de {pasos.length}</span>
          <button type="button" className="hub-button" disabled={paso === pasos.length - 1} onClick={() => onCambiarPaso(paso + 1)}>
            {pasos[paso + 1] && pasos[paso + 1].prefijo !== prefijo ? "Empezar /16 con 1 subred" : "Siguiente"}
          </button>
        </nav>
      </div>
      <div className="pe-comparacion">
        <GraficaSubredes prefijo={prefijo} subredes={subredes} servicios={servicios} onSeleccionar={n => irA(prefijo, n)} />
        <section className="pe-calculo" aria-label="Cuenta del punto seleccionado" aria-live="polite">
          <h3>{rotuloSubredes} /{prefijo} · Cuenta completa</h3>
          <p className="pe-nota">Son subredes de destino: PC1 está fuera de ellas y no se incluye en las PCs contadas.</p>
          <p>Cada /{prefijo} tiene 2<sup>{32 - prefijo}</sup> = {formatearCantidad(direccionesPorSubred)} direcciones. Descontamos red, broadcast y una puerta de enlace: quedan <b>{formatearCantidad(pcsPorSubred)} PCs por subred</b> si se ocupan las demás direcciones.</p>
          {subredes > 1 && <p>{rotuloSubredes} × {formatearCantidad(pcsPorSubred)} PCs por subred = <b>{formatearCantidad(destinos)} destinos</b>.</p>}
          <p className="pe-resultado">{formatearCantidad(destinos)} destinos × {servicios} {servicios === 1 ? "servicio" : "servicios"} = <strong><span data-testid="pruebas-proyectadas">{formatearCantidad(pruebas)}</span> pruebas</strong></p>
          <p className="pe-nota">Si cada prueba tardara {formatearSegundos(BigInt(msPorPrueba))}, una tras otra: <b>{formatearDuracion(milisegundos)}</b>. No es una medición.</p>
        </section>
      </div>
      <p className="pe-compara-prefijos"><b>Con {rotuloSubredes} a plena capacidad:</b> /24 requiere <b>{formatearCantidad(total24)}</b> pruebas; /16, <b>{formatearCantidad(total16)}</b>. Si mantenés las mismas PCs y solo cambiás la máscara, la cantidad de pruebas no cambia.</p>
    </section>
  );
}
