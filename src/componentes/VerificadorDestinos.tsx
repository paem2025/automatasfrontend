import { useEffect, useRef, useState } from "react";
import { crearDestinosDeEjemplo, nuevoDestino, type EjemploDestinos } from "../datos/destinosDeEjemplo";
import { detectarProtocoloAplicacion, simularPaquete } from "../servicios/apiSimulacion";
import type { ConfiguracionPc, EstadoServicioDestino, SolicitudSimulacion } from "../tipos/simulacion";
import { validarEntradaSimulacion } from "../utilidades/validarEntradaSimulacion";
import { verificarDestinos, type DestinoVerificacion, type EstadoDestino, type ResultadoVerificacion } from "../utilidades/verificarDestinos";
import "./verificadorDestinos.css";

const ESTADOS: Record<EstadoDestino, string> = {
  no_evaluado: "No evaluado", cumple: "Cumple", fallo_red: "Fallo de red",
  fallo_protocolo: "Fallo de protocolo", sin_respuesta: "Sin resultado"
};
const SERVICIOS: Record<EstadoServicioDestino, string> = {
  AVAILABLE: "Disponible", TCP_PORT_CLOSED: "Puerto TCP cerrado", ICMP_TIMEOUT: "Sin respuesta ICMP"
};
const CAMPOS_PC: [keyof ConfiguracionPc, string][] = [
  ["ip", "IP de destino"], ["mask", "Máscara"], ["gateway", "Puerta de enlace"]
];
const EJEMPLOS = [
  ["disponibles", "Servicios disponibles"], ["red", "Error de red en PC-B"], ["protocolo", "Error de protocolo en PC-B"]
] as const;

export default function VerificadorDestinos({ configuracion }: { configuracion: SolicitudSimulacion }) {
  const [destinos, setDestinos] = useState(() => crearDestinosDeEjemplo(configuracion, "actual"));
  const [ejemplo, setEjemplo] = useState<EjemploDestinos | null>("actual");
  const [editor, setEditor] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoVerificacion | null>(null);
  const [activo, setActivo] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const peticion = useRef<AbortController | null>(null);
  useEffect(() => () => peticion.current?.abort(), []);

  const ocupado = activo !== null;
  const paquete = configuracion.packet;
  const servicio = detectarProtocoloAplicacion(paquete);
  const servicios: EstadoServicioDestino[] = paquete.transport === "TCP" ? ["AVAILABLE", "TCP_PORT_CLOSED"]
    : paquete.transport === "ICMP" ? ["AVAILABLE", "ICMP_TIMEOUT"] : ["AVAILABLE"];
  const incidencia = resultado?.filas.find(f => f.estado.startsWith("fallo_") || f.estado === "sin_respuesta");
  const evaluados = resultado?.evaluados ?? activo ?? 0;

  function cambiarLista(lista: DestinoVerificacion[], seleccion: EjemploDestinos | null = null) {
    setDestinos(lista);
    setResultado(null);
    setAviso("");
    setEjemplo(seleccion);
  }

  function cargarEjemplo(seleccion: EjemploDestinos) {
    const lista = crearDestinosDeEjemplo(configuracion, seleccion);
    if ((seleccion === "red" || seleccion === "protocolo") && lista.length < 2) {
      setAviso("No hay dos IP de destino disponibles para este ejemplo en la LAN configurada.");
      return;
    }
    cambiarLista(lista, seleccion);
    setEditor(null);
  }

  function editar(nombre: string, cambios: Partial<DestinoVerificacion>) {
    cambiarLista(destinos.map(d => d.nombre === nombre ? { ...d, ...cambios } : d));
  }

  function agregar() {
    const destino = nuevoDestino(configuracion, destinos);
    cambiarLista([...destinos, destino]);
    setEditor(destino.nombre);
  }

  async function verificar() {
    if (peticion.current || !destinos.length) return;
    const ips = new Set<string>();
    for (const d of destinos) {
      const validacion = validarEntradaSimulacion({ ...configuracion, pc2: d.pc2 });
      if (!validacion.valid || ips.has(d.pc2.ip.trim())) {
        setAviso(!validacion.valid ? validacion.summary[0].replace(/\bPC2\b/g, d.nombre) : `La IP de ${d.nombre} ya figura en la lista. Asigná una IP distinta a cada destino.`);
        setEditor(d.nombre);
        return;
      }
      ips.add(d.pc2.ip.trim());
    }
    const control = new AbortController();
    peticion.current = control;
    setResultado(null);
    setAviso("");
    setEditor(null);
    setActivo(0);
    let indice = 0;
    try {
      const nuevo = await verificarDestinos(configuracion, destinos, (solicitud, signal) => {
        setActivo(indice++);
        return simularPaquete(solicitud, signal);
      }, { signal: control.signal });
      if (!control.signal.aborted) setResultado(nuevo);
    } catch {
      if (!control.signal.aborted) setAviso("No se pudo completar la verificación. No hay una decisión sobre el conjunto.");
    } finally {
      if (!control.signal.aborted) setActivo(null);
      peticion.current = null;
    }
  }

  if (servicio === "DHCP") {
    return <section className="verificador-destinos">
      <h3>DHCP no comprueba un servicio en cada PC</h3>
      <p>En esta simulación el servidor DHCP es Router1. Para verificar destinos individuales, elegí por ejemplo HTTPS (TCP/443) o DNS (UDP/53) en la configuración del paquete.</p>
    </section>;
  }
  return (
    <section className="verificador-destinos" aria-label="Verificación del conjunto de destinos">
      <header className="vd-encabezado">
        <p className="vd-etiqueta">Pregunta de decisión · Teoría de la Computación</p>
        <h3>¿PC1 puede comunicarse con todos los destinos usando {servicio}?</h3>
        <p>Se prueba una PC por vez en el lugar de PC2, sin modificar la topología. Un solo fallo alcanza para responder «no».</p>
        <div className="vd-contexto">
          <span>PC1: <b>{configuracion.pc1.ip || "sin IP"}</b></span>
          <span>Router1 eth1: <b>{configuracion.router.eth1.ip || "sin IP"}</b></span>
          <span><b>{paquete.transport}{paquete.transport === "ICMP" ? "" : `/${paquete.destinationPort}`}</b></span>
        </div>
      </header>
      <div className="vd-ejemplos" role="group" aria-label="Ejemplos de destinos">
        <span>Ejemplos</span>
        {EJEMPLOS.map(([valor, titulo]) => (
          <button key={valor} type="button" aria-pressed={ejemplo === valor}
            disabled={ocupado || (valor === "protocolo" && servicios.length === 1)} onClick={() => cargarEjemplo(valor)}>
            {titulo}
          </button>
        ))}
      </div>
      {servicios.length === 1 && <small>El simulador no ofrece un fallo de servicio configurable para UDP. Para probar el rechazo de un puerto, elegí TCP en la configuración del paquete.</small>}
      <ol className="vd-lista" aria-label="Destinos en orden de verificación">
        {destinos.map((destino, i) => {
          const fila = resultado?.filas[i];
          const estado = fila?.estado ?? (activo === i ? "evaluando" : activo !== null && i < activo ? "cumple" : "pendiente");
          const textoEstado = estado === "evaluando" ? "Evaluando…" : estado === "pendiente" ? "Pendiente" : ESTADOS[estado];
          const expandido = editor === destino.nombre;
          return (
            <li key={destino.nombre} data-estado={estado}>
              <div className="vd-fila">
                <strong>{destino.nombre}</strong>
                <span className="vd-ip">{destino.pc2.ip || "Sin IP"}</span>
                <span className="vd-estado">{textoEstado}</span>
                <button type="button" aria-label={`${expandido ? "Cerrar edición de" : "Editar"} ${destino.nombre}`}
                  aria-expanded={expandido} disabled={ocupado} onClick={() => setEditor(expandido ? null : destino.nombre)}>
                  {expandido ? "Listo" : "Editar"}
                </button>
              </div>
              {expandido && <div className="vd-edicion">
                {CAMPOS_PC.map(([campo, etiqueta]) => <label key={campo}>{etiqueta}
                  <input value={destino.pc2[campo]} autoComplete="off" spellCheck={false} disabled={ocupado}
                    onChange={e => editar(destino.nombre, { pc2: { ...destino.pc2, [campo]: e.target.value } })} />
                </label>)}
                <label>Servicio destino
                  <select value={destino.estadoServicio} disabled={ocupado || servicios.length === 1}
                    onChange={e => editar(destino.nombre, { estadoServicio: e.target.value as EstadoServicioDestino })}>
                    {servicios.map(s => <option key={s} value={s}>{SERVICIOS[s]}</option>)}
                  </select>
                </label>
                <button type="button" disabled={ocupado} onClick={() => {
                  cambiarLista(destinos.filter(d => d.nombre !== destino.nombre));
                  setEditor(null);
                }}>Quitar {destino.nombre}</button>
              </div>}
            </li>
          );
        })}
      </ol>
      {!destinos.length && <p>Agregá al menos un destino para verificar la lista.</p>}
      <div className="vd-acciones">
        <button className="vd-principal" type="button" disabled={ocupado || !destinos.length} onClick={verificar}>
          {ocupado ? "Verificando…" : "Verificar destinos"}
        </button>
        <button type="button" disabled={ocupado} onClick={agregar}>Agregar destino</button>
      </div>
      {aviso && <p className="vd-aviso" role="alert">{aviso}</p>}
      {resultado && <div className="vd-resultado" data-decision={resultado.decision} role="status">
        <strong>{resultado.decision === "todos_cumplen" ? "Sí: todos los destinos cumplen."
          : resultado.decision === "inconcluso" ? "Sin decisión: no se obtuvo un resultado."
          : `No: falló la verificación de ${incidencia?.destino.nombre} por ${incidencia?.estado === "fallo_red" ? "red" : "protocolo"}.`}</strong>
        {incidencia && <p>{incidencia.estado === "fallo_red" ? "No se evaluó el protocolo. "
          : incidencia.estado === "fallo_protocolo" ? "La red fue aceptada. " : "No se cuenta como fallo de la PC. "}{incidencia.motivo}</p>}
        <p>Destinos evaluados: <b>{evaluados} de {destinos.length}</b>.</p>
      </div>}
      <details className="vd-teoria">
        <summary>¿Por qué termina y cuántas pruebas necesita?</summary>
        <p>La lista es finita y se intenta cada destino a lo sumo una vez. Si la simulación confirma un fallo de red o de protocolo, ya hay un contraejemplo. Si el simulador no responde, el resultado es inconcluso: no es un fallo demostrado de la PC.</p>
        <p>Con D destinos y un servicio fijo, el mejor caso es 1 comprobación (falla el primero) y el peor es D (fallan recién al final o pasan todos). El número de comprobaciones en el peor caso crece linealmente: Θ(D).</p>
      </details>
    </section>
  );
}
