import { useState } from "react";
import {
  escenariosEscala, formatearCantidad, formatearDuracion, formatearSegundos, proyectarEscala, serviciosProyectados, type IdEscenarioEscala
} from "../utilidades/proyectarEscala";
import "./proyeccionEscala.css";
import RecorridoSubredes from "./RecorridoSubredes";

const msPorPrueba = 100;
type VistaEscala = Exclude<IdEscenarioEscala, "ipv6-64" | "ipv6-conocidas"> | "subredes" | "ipv6";

/** Muestra las mismas cantidades que calcula la proyección, sin simular ni enumerar destinos. */
export function CuentaDePruebas({ escenario, servicios }: { escenario: IdEscenarioEscala; servicios: number }) {
  const opcion = escenariosEscala.find(item => item.id === escenario)!;
  const { destinos, pruebas, milisegundos } = proyectarEscala(escenario, servicios, msPorPrueba);
  const esBarrido = escenario === "ipv6-64";
  const cantidad = formatearCantidad(destinos);
  const factorDestinos = esBarrido ? "2⁶⁴" : cantidad;
  const unidad = esBarrido ? "direcciones" : destinos === 1n ? "PC" : "PCs";
  const seleccionados = serviciosProyectados.slice(0, servicios);
  const segundos = formatearSegundos(milisegundos);
  const duracion = formatearDuracion(milisegundos);
  return (
    <div className="pe-cuenta" aria-live="polite">
      <ol className="pe-pasos" aria-label="La cuenta paso a paso">
        <li>
          <h3>{esBarrido ? "¿Cuántas direcciones revisamos?" : "¿Cuántas PCs comprobamos?"}</h3>
          <p className="pe-operacion">{opcion.cuentaDestinos}</p>
          <p className="pe-nota">{opcion.descripcion}</p>
        </li>
        <li>
          <h3>Por {esBarrido ? "dirección" : "PC"}: {servicios} {servicios === 1 ? "prueba" : "pruebas"}</h3>
          <ul className="pe-servicios" aria-label="Una prueba por servicio en cada destino">
            {seleccionados.map(s => <li key={s.nombre}>
              1 de <strong>{s.nombre}</strong> <small>({s.transporte})</small>
            </li>)}
          </ul>
        </li>
        <li className="pe-total">
          <h3>¿Cuántas pruebas son en total?</h3>
          <p className="pe-operacion">{factorDestinos} {unidad} × {servicios} {servicios === 1 ? "servicio" : "servicios"} ={" "}
            <strong><span data-testid="pruebas-proyectadas">{formatearCantidad(pruebas)}</span> {pruebas === 1n ? "prueba" : "pruebas"}</strong>
          </p>
          {esBarrido && <p className="pe-nota">Son intentos, no respuestas exitosas.</p>}
        </li>
      </ol>
      <div className="pe-tiempo">
        <h3>¿Cuánto tardaría?</h3>
        <p className="pe-nota">Supongamos que cada prueba tarda {formatearSegundos(BigInt(msPorPrueba))} y se hacen una por una. No es un tiempo medido.</p>
        {esBarrido
          ? <p>2⁶⁴ × {servicios} × {formatearSegundos(BigInt(msPorPrueba))} <b>{duracion}</b></p>
          : <p>{formatearCantidad(pruebas)} × {formatearSegundos(BigInt(msPorPrueba))} = <b>{segundos}</b>{milisegundos >= 60_000n && <> ({duracion})</>}</p>}
      </div>
    </div>
  );
}

export default function ProyeccionEscala() {
  const [vista, elegirVista] = useState<VistaEscala>("subredes");
  const [ipv6, elegirIpv6] = useState<"ipv6-conocidas" | "ipv6-64">("ipv6-conocidas");
  const [paso, cambiarPaso] = useState(0);
  const [servicios, elegirServicios] = useState(1);
  const [mostrarTeoria, cambiarTeoria] = useState(false);
  const escenario = vista === "ipv6" ? ipv6 : vista;
  return (
    <section className="proyeccion-escala" aria-label="Costo de verificar destinos y servicios">
      <div className="pe-intro">
        <p><b>¿Cuántas pruebas necesitaría PC1 para comprobar todos los destinos?</b> Una por cada servicio en cada destino. Contamos verificaciones de servicios, no paquetes ni saltos. Si solo queremos saber si todos cumplen, un primer fallo permite parar antes.</p>
      </div>
      <div className="pe-controles">
        <label>Escenario
          <select value={vista} onChange={e => elegirVista(e.target.value as VistaEscala)}>
            <option value="subredes">IPv4 · crecer de 1 a 100 subredes</option>
            <option value="ipv6">IPv6 /64 · PCs conocidas o todas las direcciones</option>
            <optgroup label="Otros ejemplos IPv4">
              {escenariosEscala.filter(o => o.id !== "ipv6-64" && o.id !== "ipv6-conocidas")
                .map(o => <option key={o.id} value={o.id}>{o.etiqueta}</option>)}
            </optgroup>
          </select>
        </label>
        <label>Servicios por destino
          <select value={servicios} onChange={e => elegirServicios(Number(e.target.value))}>
            {serviciosProyectados.map((servicio, i) =>
              <option key={servicio.nombre} value={i + 1}>{i + 1}: {serviciosProyectados.slice(0, i + 1).map(s => s.nombre).join(" + ")}</option>
            )}
          </select>
        </label>
      </div>
      {vista === "ipv6" && <div className="pe-prefijos" role="group" aria-label="Qué contar en la misma subred IPv6">
        <button type="button" className="hub-button" aria-pressed={ipv6 === "ipv6-conocidas"} onClick={() => elegirIpv6("ipv6-conocidas")}>Solo 255 PCs conocidas</button>
        <button type="button" className="hub-button" aria-pressed={ipv6 === "ipv6-64"} onClick={() => elegirIpv6("ipv6-64")}>Toda la /64</button>
      </div>}
      {escenario === "subredes"
        ? <RecorridoSubredes paso={paso} onCambiarPaso={cambiarPaso} servicios={servicios} msPorPrueba={msPorPrueba} />
        : <CuentaDePruebas escenario={escenario} servicios={servicios} />}
      <div className="pe-teoria">
        <button type="button" className="hub-button" aria-expanded={mostrarTeoria} aria-controls="explicacion-escala"
          onClick={() => cambiarTeoria(!mostrarTeoria)}>¿Dónde entra la complejidad?</button>
        <div id="explicacion-escala" hidden={!mostrarTeoria}>
          <p><b>Medimos el trabajo de revisar la lista, no el de dibujar la gráfica.</b> Con D destinos y S servicios, revisar todos los pares cuesta D × S pruebas. Con servicios fijos el costo es lineal, Θ(D): duplicar los destinos duplica las pruebas.</p>
          {vista === "ipv6" && <p>Solo si se revisa cada dirección, con b bits libres hay 2ᵇ candidatas. Es exponencial respecto de los bits, no respecto de las PCs conocidas.</p>}
          <p>«Simular paquete» evalúa una comunicación de PC1 a PC2. Esta proyección solo cuenta las pruebas que harían falta para los destinos y servicios elegidos; no las ejecuta.</p>
        </div>
      </div>
    </section>
  );
}
