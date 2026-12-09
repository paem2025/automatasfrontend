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
          <button type="button" className="hub-button" disabled={paso === pasos.length - 1} onClick={() => onCambiarPaso(paso + 1)}>Siguiente</button>
        </nav>
      </div>
      <div className="pe-comparacion">
        <GraficaSubredes prefijo={prefijo} subredes={subredes} servicios={servicios} onSeleccionar={n => irA(prefijo, n)} />
        <section className="pe-calculo" aria-label="Cuenta del punto seleccionado" aria-live="polite">
          <h3>{rotuloSubredes} /{prefijo} · La cuenta</h3>
          <p>Quedan {32 - prefijo} bits para direcciones: 2<sup>{32 - prefijo}</sup> = {formatearCantidad(direccionesPorSubred)}.
            {" "}<b>{formatearCantidad(direccionesPorSubred)} − 3 = {formatearCantidad(pcsPorSubred)} PCs por subred.</b> Reservamos red, broadcast y gateway; suponemos una PC en cada dirección restante.</p>
          <p>{subredes} × {formatearCantidad(pcsPorSubred)} PCs = <b>{formatearCantidad(destinos)} destinos</b>.</p>
          <p className="pe-resultado">{formatearCantidad(destinos)} destinos × {servicios} {servicios === 1 ? "servicio" : "servicios"} = <strong><span data-testid="pruebas-proyectadas">{formatearCantidad(pruebas)}</span> pruebas</strong></p>
          <p className="pe-nota">Tiempo estimado: <b>{formatearDuracion(milisegundos)}</b> si PC1 hace una prueba tras otra a {formatearSegundos(BigInt(msPorPrueba))} por prueba.</p>
        </section>
      </div>
      <figure className="pe-misma-escala">
        <figcaption><b>Si solo cambia el prefijo</b> · {rotuloSubredes}, mismos servicios y misma escala</figcaption>
        {[total24, total16].map((total, i) => <div className="pe-par" key={prefijosComparacion[i]}>
          <span>/{prefijosComparacion[i]}</span>
          <span className="pe-pista-par" aria-hidden="true"><span style={{ width: `${100 * Number(total) / Number(total16)}%` }} /></span>
          <b>{formatearCantidad(total)} pruebas</b>
        </div>)}
      </figure>
    </section>
  );
}
