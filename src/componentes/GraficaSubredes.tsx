import {
  cantidadesSubredes, formatearCantidad, proyectarSubredes,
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
  const maximo = filas[filas.length - 1].pruebas;
  return (
    <figure className="grafica-subredes">
      <figcaption>
        <strong>Pruebas por cantidad de subredes</strong>
        <span>IPv4 /{prefijo} · {servicios} {servicios === 1 ? "servicio" : "servicios"} por PC. Elegí una fila para ver la cuenta.</span>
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
              <span className="gs-barra" style={{ width: `${(100n * pruebas) / maximo}%` }} />
            </span>
          </button>;
        })}
      </div>
      <p className="gs-escala">Escala lineal de 0 a {formatearCantidad(maximo)} pruebas. Al cambiar el prefijo o los servicios, cambia la escala: compará los números.</p>
    </figure>
  );
}
