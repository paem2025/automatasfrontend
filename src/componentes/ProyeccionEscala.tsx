import { useState } from "react";
import {
  escenariosEscala, formatearCantidad, formatearDuracion, proyectarEscala, type IdEscenarioEscala
} from "../utilidades/proyectarEscala";
import "./proyeccionEscala.css";

// Una prueba es un par (destino, servicio), no un paquete ni una transición del AFD.
const serviciosPorDestino = [
  { nombre: "HTTPS", transporte: "TCP/443" },
  { nombre: "DNS", transporte: "UDP/53" },
  { nombre: "HTTP", transporte: "TCP/80" }
];
const msSupuestosPorPrueba = 100;

export default function ProyeccionEscala() {
  const [escenario, elegirEscenario] = useState<IdEscenarioEscala>("actual");
  const [servicios, elegirServicios] = useState(1);
  const [mostrarTeoria, cambiarTeoria] = useState(false);
  const { destinos, pruebas, milisegundos } = proyectarEscala(escenario, servicios, msSupuestosPorPrueba);
  const descripcion = escenariosEscala.find(opcion => opcion.id === escenario)?.descripcion;
  const esEspacioCompleto = escenario === "ipv6-64";
  const esIpv6 = esEspacioCompleto || escenario === "ipv6-conocidas";
  const unidad = esEspacioCompleto ? "direcciones candidatas" : destinos === 1n ? "PC de destino" : "PCs de destino";
  const serviciosElegidos = serviciosPorDestino.slice(0, servicios).map(s => `${s.nombre} (${s.transporte})`).join(", ");

  return (
    <section className="proyeccion-escala" aria-label="Costo de verificar destinos y servicios">
      <div className="pe-controles">
        <label>Escenario
          <select value={escenario} onChange={e => elegirEscenario(e.target.value as IdEscenarioEscala)}>
            {escenariosEscala.map(opcion => <option key={opcion.id} value={opcion.id}>{opcion.etiqueta}</option>)}
          </select>
        </label>
        <label>Servicios por destino
          <select value={servicios} onChange={e => elegirServicios(Number(e.target.value))}>
            {serviciosPorDestino.map((servicio, i) =>
              <option key={servicio.nombre} value={i + 1}>{i + 1} · {serviciosPorDestino.slice(0, i + 1).map(s => s.nombre).join(" + ")}</option>
            )}
          </select>
        </label>
      </div>
      <div className="pe-resumen" aria-live="polite" aria-atomic="true">
        <p className="pe-etiqueta">Pruebas para cubrir todo el escenario</p>
        <p className="pe-total" data-testid="pruebas-proyectadas">{formatearCantidad(pruebas)}</p>
        <p>{formatearCantidad(destinos)} {unidad} × {servicios} {servicios === 1 ? "servicio" : "servicios"} por destino</p>
        <p className="pe-supuesto">{descripcion}</p>
        <p className="pe-tiempo">En serie, a {msSupuestosPorPrueba} ms por prueba: <strong>{formatearDuracion(milisegundos)}</strong>. Tiempo supuesto, no medido.</p>
      </div>
      <p>Por cada {esEspacioCompleto ? "dirección candidata" : "PC"} se {servicios === 1 ? "hace 1 prueba" : `hacen ${servicios} pruebas`}.
        {" "}Agregar otro servicio a {esEspacioCompleto ? "todas las direcciones" : "la lista"} sumaría <b>{formatearCantidad(destinos)} {destinos === 1n ? "prueba" : "pruebas"}</b>.</p>
      <p className="pe-lectura">{esEspacioCompleto
        ? "Recorrer todo el espacio no es comprobar PCs instaladas. Se cuenta cada dirección de la /64, incluso si no tiene un equipo."
        : esIpv6
          ? "Si conocés las 255 PCs, son las únicas que se prueban. Pasar de IPv4 a IPv6 no multiplica esas pruebas."
          : "Suponemos que todos los servicios elegidos funcionan. Para confirmarlo, PC1 necesita comprobar hasta el último par destino–servicio."}</p>
      {esIpv6 && <button type="button" className="hub-button pe-contraste"
        onClick={() => elegirEscenario(esEspacioCompleto ? "ipv6-conocidas" : "ipv6-64")}>
        {esEspacioCompleto ? "Comparar con 255 PCs conocidas" : "Comparar con toda la /64"}
      </button>}
      <div className="pe-teoria">
        <button type="button" className="hub-button" aria-expanded={mostrarTeoria} aria-controls="explicacion-escala"
          onClick={() => cambiarTeoria(!mostrarTeoria)}>¿Dónde entra la complejidad?</button>
        <div id="explicacion-escala" hidden={!mostrarTeoria}>
          <p>Una prueba comprueba si PC1 puede usar un servicio en un destino. En este ejemplo: {serviciosElegidos}. No contamos los saltos del paquete ni los pasos internos de los autómatas.</p>
          <p>Con <b>D destinos</b> y <b>S servicios</b>, cubrirlos todos requiere <b>D × S</b> pruebas. Con servicios fijos el crecimiento es lineal, <b>Θ(D)</b>: duplicar las PCs duplica el trabajo. Si la pregunta es si todos cumplen, el primer fallo alcanza para responder «no».</p>
          <p>Si recorrés cada dirección con <b>b bits de host</b>, hay <b>2ᵇ</b> candidatas. Un bit más duplica el espacio. En IPv6 /64 quedan 128 − 64 = 64 bits: con un servicio serían <b>2⁶⁴ pruebas</b>. Es exponencial respecto de los bits, no respecto de las PCs conocidas.</p>
        </div>
      </div>
    </section>
  );
}
