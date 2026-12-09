import {
  cantidadesSubredes, formatearCantidad, proyectarSubredes, serviciosProyectados,
  type CantidadSubredes, type PrefijoComparacion
} from "../utilidades/proyectarEscala";
import "./graficaSubredes.css";

type PropiedadesGrafica = {
  prefijo: PrefijoComparacion;
  subredes: CantidadSubredes;
  servicios: number;
  onSeleccionar: (cantidad: CantidadSubredes) => void;
};

export default function GraficaSubredes({ prefijo, subredes, servicios, onSeleccionar }: PropiedadesGrafica) {
  const filas = cantidadesSubredes.map(cantidad => ({
    cantidad, pruebas: proyectarSubredes(prefijo, cantidad, servicios).pruebas
  }));
  // Escala estable para las tres selecciones de servicios ofrecidas en el modal.
  const maxSubredes = cantidadesSubredes[cantidadesSubredes.length - 1];
  const maximo = proyectarSubredes(prefijo, maxSubredes, serviciosProyectados.length).pruebas;
  return (
    <figure className="grafica-subredes">
      <figcaption>
        <strong>¿Qué pasa al sumar subredes?</strong>
        <span>Pruebas en IPv4 /{prefijo} · {servicios} {servicios === 1 ? "servicio" : "servicios"} por PC. Elegí una fila para ver la cuenta.</span>
      </figcaption>
      <div className="gs-filas" role="group" aria-label={`Elegir cantidad de subredes /${prefijo}`}>
        {filas.map(({ cantidad, pruebas }) => {
          const activa = cantidad === subredes;
          const etiqueta = cantidad === 1 ? "1 subred" : `${cantidad} subredes`;
          const total = formatearCantidad(pruebas);
          return <button type="button" key={cantidad} className="gs-fila"
            aria-label={`${etiqueta}: ${total} pruebas`} aria-pressed={activa}
            onClick={() => onSeleccionar(cantidad)}>
            <span className="gs-rotulo">
              <span>{etiqueta} {activa && <small>· En detalle</small>}</span>
              <strong>{total} pruebas</strong>
            </span>
            <span className="gs-pista" aria-hidden="true">
              <span className="gs-barra" style={{ width: `${100 * Number(pruebas) / Number(maximo)}%` }} />
            </span>
          </button>;
        })}
      </div>
      <div className="gs-eje"><span>0</span><span>{formatearCantidad(maximo)} pruebas</span></div>
      <p className="gs-escala">El eje llega a {maxSubredes} subredes con {serviciosProyectados.length} servicios. No cambia al sumar servicios; sí al cambiar de prefijo.</p>
    </figure>
  );
}
