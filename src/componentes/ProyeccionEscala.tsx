import { useState } from "react";
import {
  escenariosEscala, formatearCantidad, formatearDuracion, formatearSegundos, proyectarEscala, type IdEscenarioEscala
} from "../utilidades/proyectarEscala";
import "./proyeccionEscala.css";
import RecorridoSubredes from "./RecorridoSubredes";

const catalogo = [
  { nombre: "HTTPS", transporte: "TCP/443" },
  { nombre: "DNS", transporte: "UDP/53" },
  { nombre: "HTTP", transporte: "TCP/80" }
];
const msPorPrueba = 100;

/** Muestra las mismas cantidades que calcula la proyección, sin simular ni enumerar destinos. */
export function CuentaDePruebas({ escenario, servicios }: { escenario: IdEscenarioEscala; servicios: number }) {
  const opcion = escenariosEscala.find(item => item.id === escenario)!;
  const { destinos, pruebas, milisegundos } = proyectarEscala(escenario, servicios, msPorPrueba);
  const esBarrido = escenario === "ipv6-64";
  const cantidad = formatearCantidad(destinos);
  const factorDestinos = esBarrido ? "2⁶⁴" : cantidad;
  const unidad = esBarrido ? "direcciones" : destinos === 1n ? "PC" : "PCs";
  const seleccionados = catalogo.slice(0, servicios);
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
          <h3>¿Qué probamos en cada {esBarrido ? "dirección" : "PC"}?</h3>
          <ul className="pe-servicios" aria-label="Pruebas por servicio">
            {seleccionados.map(s => <li key={s.nombre}>
              <strong>{s.nombre}</strong> <small>({s.transporte})</small>:
              {" "}{factorDestinos} {destinos === 1n ? "prueba" : "pruebas"}
            </li>)}
          </ul>
        </li>
        <li className="pe-total">
          <h3>¿Cuántas pruebas son en total?</h3>
          <p className="pe-operacion">{factorDestinos} {unidad} × {servicios} {servicios === 1 ? "servicio" : "servicios"} ={" "}
            <strong><span data-testid="pruebas-proyectadas">{formatearCantidad(pruebas)}</span> {pruebas === 1n ? "prueba" : "pruebas"}</strong>
          </p>
          <p className="pe-nota">{esBarrido
            ? "Este total cuenta intentos, incluso para direcciones sin equipo. No significa que todos respondan."
            : servicios > 1
              ? `Sumar ${seleccionados[servicios - 1].nombre} agrega ${cantidad} ${destinos === 1n ? "prueba" : "pruebas"} a las de ${seleccionados.slice(0, -1).map(s => s.nombre).join(" y ")}. Son las mismas PCs.`
              : `Con el doble de destinos y solo HTTPS pasarías de ${cantidad} a ${formatearCantidad(2n * pruebas)} pruebas.`}</p>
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
  const [escenario, elegirEscenario] = useState<IdEscenarioEscala | "subredes">("subredes");
  const [paso, cambiarPaso] = useState(0);
  const [servicios, elegirServicios] = useState(1);
  const [mostrarTeoria, cambiarTeoria] = useState(false);
  const esBarrido = escenario === "ipv6-64";
  const esIpv6 = esBarrido || escenario === "ipv6-conocidas";
  return (
    <section className="proyeccion-escala" aria-label="Costo de verificar destinos y servicios">
      <div className="pe-intro">
        <p><b>Una prueba = un servicio en un destino.</b> PC1 es siempre el origen; no contamos switches ni saltos del paquete.
          {escenario === "subredes" && " Con «Siguiente» recorrés 1, 50 y 100 subredes /24 y después repetís con /16."}</p>
      </div>
      <div className="pe-controles">
        <label>Escenario
          <select value={escenario} onChange={e => elegirEscenario(e.target.value as typeof escenario)}>
            <option value="subredes">Comparar subredes IPv4: /24 y /16</option>
            <optgroup label="Otros escenarios">
              {escenariosEscala.map(opcion => <option key={opcion.id} value={opcion.id}>{opcion.etiqueta}</option>)}
            </optgroup>
          </select>
        </label>
        <label>Servicios por destino
          <select value={servicios} onChange={e => elegirServicios(Number(e.target.value))}>
            {catalogo.map((servicio, i) =>
              <option key={servicio.nombre} value={i + 1}>{catalogo.slice(0, i + 1).map(s => s.nombre).join(" + ")}</option>
            )}
          </select>
        </label>
      </div>
      {escenario === "subredes"
        ? <RecorridoSubredes paso={paso} onCambiarPaso={cambiarPaso} servicios={servicios} msPorPrueba={msPorPrueba} />
        : <CuentaDePruebas escenario={escenario} servicios={servicios} />}
      {esIpv6 && <button type="button" className="hub-button pe-contraste"
        onClick={() => elegirEscenario(esBarrido ? "ipv6-conocidas" : "ipv6-64")}>
        {esBarrido ? "Comparar con 255 PCs conocidas" : "Comparar con toda la /64"}
      </button>}
      <div className="pe-teoria">
        <button type="button" className="hub-button" aria-expanded={mostrarTeoria} aria-controls="explicacion-escala"
          onClick={() => cambiarTeoria(!mostrarTeoria)}>¿Dónde entra la complejidad?</button>
        <div id="explicacion-escala" hidden={!mostrarTeoria}>
          <p><b>Si duplicás las PCs y mantenés los servicios, duplicás las pruebas.</b> Con D destinos y S servicios, revisar todos los pares cuesta D × S pruebas. Si S no cambia, ese crecimiento es lineal: Θ(D). Para afirmar que todos funcionan se necesitan todas las pruebas; para responder «no», alcanza el primer fallo.</p>
          <p><b>Si en cambio recorrés todas las direcciones, cada bit libre duplica los candidatos.</b> Con b bits son 2ᵇ direcciones: es exponencial respecto de los bits. Una /64 con solo 255 PCs conocidas sigue teniendo una lista de 255; el salto a 2⁶⁴ aparece únicamente si decidís revisar todo el espacio.</p>
        </div>
      </div>
    </section>
  );
}
