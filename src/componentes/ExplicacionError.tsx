import { TransicionAutomata, SolicitudSimulacion, RespuestaSimulacion, PasoSimulacion } from "../tipos/simulacion";
import {
  formatearEstadoAutomata,
  formatearTransicionAutomata,
  formatearNombreDispositivo,
  formatearRecorridoRed,
  formatearSimboloTransicion
} from "../utilidades/etiquetasVisuales";

interface ExplicacionErrorProps {
  apiError: string | null;
  request: SolicitudSimulacion;
  result: RespuestaSimulacion | null;
}

export default function ExplicacionError({ apiError, request, result }: ExplicacionErrorProps) {
  const diagnosis = construirDiagnostico(apiError, result, request);

  return (
    <section className="panel error-explanation-panel">
      <header className="panel-header">
        <h2>Explicacion detallada del error</h2>
        <p>{diagnosis.summary}</p>
      </header>

      <div className="error-detail-grid">
        <article className="error-detail-card error-detail-main">
          <p className="error-detail-kicker">Que pasó</p>
          <h3>{diagnosis.title}</h3>
          <p>{diagnosis.reason}</p>
        </article>

        <article className="error-detail-card">
          <p className="error-detail-kicker">Donde se corto</p>
          <h3>{diagnosis.stopPoint}</h3>
          <p>{diagnosis.stopExplanation}</p>
        </article>
      </div>

      {(diagnosis.failedNetworkTransition || diagnosis.failedProtocolTransition) && (
        <div className="error-detail-grid">
          {diagnosis.failedNetworkTransition && (
            <article className="error-detail-card error-detail-main">
              <p className="error-detail-kicker">Causa principal · Automata de red</p>
              <h3>La validacion de red rechazo la configuracion</h3>
              <code className="error-transition-code">
                {formatearTransicionAutomata(diagnosis.failedNetworkTransition)}
              </code>
              <p>{explicarTransicion(diagnosis.failedNetworkTransition)}</p>
            </article>
          )}

          {diagnosis.failedProtocolTransition && (
            <article className="error-detail-card error-detail-protocol">
              <p className="error-detail-kicker">
                {diagnosis.failedNetworkTransition
                  ? "Consecuencia · Automata de protocolo"
                  : "Causa principal · Automata de protocolo"}
              </p>
              <h3>
                {diagnosis.failedNetworkTransition
                  ? "El protocolo no pudo completar su recorrido"
                  : "El protocolo produjo el rechazo"}
              </h3>
              <code className="error-transition-code">
                {formatearTransicionAutomata(diagnosis.failedProtocolTransition)}
              </code>
              <p>{explicarTransicion(diagnosis.failedProtocolTransition)}</p>
              <p>
                {explicarRelacionProtocolo(
                  diagnosis.failedProtocolTransition,
                  diagnosis.failedNetworkTransition
                )}
              </p>
            </article>
          )}
        </div>
      )}

      <div className="error-detail-grid">
        <article className="error-detail-card">
          <p className="error-detail-kicker">Que revisar</p>
          <ul className="error-detail-list">
            {diagnosis.recommendations.map((recommendation) => (
              <li key={recommendation}>{recommendation}</li>
            ))}
          </ul>
        </article>

        <article className="error-detail-card">
          <p className="error-detail-kicker">Valores involucrados</p>
          <dl className="error-value-list">
            {diagnosis.values.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </article>
      </div>

      {diagnosis.failedStep && (
        <article className="error-detail-card">
          <p className="error-detail-kicker">Paso explicado</p>
          <p>{diagnosis.failedStep.description}</p>
        </article>
      )}
    </section>
  );
}

export function construirDiagnostico(apiError: string | null, result: RespuestaSimulacion | null, request: SolicitudSimulacion) {
  if (apiError) {
    return {
      failedStep: null,
      failedNetworkTransition: null,
      failedProtocolTransition: null,
      failedTransition: null,
      reason: apiError,
      recommendations: [
        "Verificar que el servicio de simulacion este levantado y escuchando en /api/simulate.",
        "Revisar la variable VITE_API_BASE_URL si el servicio usa otro puerto.",
        "Confirmar que la respuesta del servicio sea JSON valido y tenga los campos esperados."
      ],
      stopExplanation: "La simulacion no llego a construir el automata porque fallo la comunicacion con el servicio.",
      stopPoint: "Antes de iniciar el recorrido",
      summary: "El error no viene del paquete sino de la comunicacion con el servicio de simulacion.",
      title: "No se pudo ejecutar la simulacion",
      values: [
        { label: "Ruta del servicio", value: "/api/simulate" },
        { label: "Protocolo", value: request.packet.transport },
        { label: "Puerto destino", value: request.packet.destinationPort || "-" }
      ]
    };
  }

  if (!result) {
    return {
      failedStep: null,
      failedNetworkTransition: null,
      failedProtocolTransition: null,
      failedTransition: null,
      reason: "Todavia no hay una simulacion con error para explicar.",
      recommendations: ["Ejecutar una simulacion para generar un diagnostico."],
      stopExplanation: "No hay recorrido ni transiciones disponibles.",
      stopPoint: "Sin simulacion",
      summary: "Ejecuta el test para ver una explicacion detallada.",
      title: "Sin error detectado",
      values: []
    };
  }

  if (result.networkAccepted && result.protocolAccepted) {
    return {
      failedStep: null,
      failedNetworkTransition: null,
      failedProtocolTransition: null,
      failedTransition: null,
      reason: result.reason,
      recommendations: ["El paquete fue entregado correctamente; no hay error que corregir."],
      stopExplanation: "El recorrido completo llego hasta PC2.",
      stopPoint: formatearRecorridoRed(result.reachedPath),
      summary: "La simulacion termino de forma correcta.",
      title: "No hay error en esta simulacion",
      values: construirValoresRelevantes(request)
    };
  }

  const failedNetworkTransition = buscarTransicionFallida(result.networkAutomataTrace);
  const failedProtocolTransition = buscarTransicionFallida(result.protocolAutomataTrace);
  const failedTransition = failedNetworkTransition ?? failedProtocolTransition;
  const failedStep = buscarPasoFallido(result.steps);
  const stopPoint = result.reachedPath.length > 0 ? formatearNombreDispositivo(result.reachedPath[result.reachedPath.length - 1]) : "PC 1";
  const recommendations = construirRecomendaciones(result.reason, failedTransition, request);

  return {
    failedStep,
    failedNetworkTransition,
    failedProtocolTransition,
    failedTransition,
    reason: result.reason,
    recommendations,
    stopExplanation: construirExplicacionDetencion(result, failedTransition, stopPoint),
    stopPoint,
    summary: failedNetworkTransition
      ? "La configuracion de red fue rechazada y el protocolo no pudo completar su recorrido."
      : "La red alcanzo correctamente a PC2, pero el intercambio de protocolo fue rechazado.",
    title: result.resultLabel,
    values: construirValoresRelevantes(request)
  };
}

function explicarRelacionProtocolo(
  protocolTransition: TransicionAutomata,
  networkTransition: TransicionAutomata | null
): string {
  if (!networkTransition) {
    return "El rechazo se produjo dentro del intercambio representado por el automata de protocolo.";
  }

  if (protocolTransition.symbol === "PRECHECK_FAILED") {
    return "El protocolo no llego a comenzar porque la configuracion ya habia sido rechazada por el automata de red.";
  }

  return "Esta falla protocolar es una consecuencia del problema de red: no representa un segundo error independiente.";
}

function buscarTransicionFallida(transitions: TransicionAutomata[]): TransicionAutomata | null {
  return transitions.find((transition) => transition.status === "error") ?? null;
}

function buscarPasoFallido(steps: PasoSimulacion[]): PasoSimulacion | null {
  return steps.find((step) => step.status === "error") ?? null;
}

function construirExplicacionDetencion(
  result: RespuestaSimulacion,
  failedTransition: TransicionAutomata | null,
  stopPoint: string
): string {
  const path = result.reachedPath.length > 0 ? formatearRecorridoRed(result.reachedPath) : "PC 1";
  if (!failedTransition) {
    return `El recorrido alcanzado fue ${path}. El sistema no pudo continuar despues de ${stopPoint}.`;
  }

  return `El recorrido alcanzado fue ${path}. En ${stopPoint}, el automata tomo la transicion ${formatearSimboloTransicion(
    failedTransition.symbol
  )} y termino en ${formatearEstadoAutomata(failedTransition.to)}.`;
}

function explicarTransicion(transition: TransicionAutomata): string {
  const explanations: Record<string, string> = {
    GATEWAY_INVALIDO: "La puerta de enlace configurada no cumple la condicion esperada para salir de la red local.",
    GATEWAY_FUERA_DE_RED: "PC1 no puede alcanzar su puerta de enlace porque no pertenece a la misma subred.",
    GATEWAY_NO_CORRESPONDE_ROUTER: "PC1 envia a la puerta de enlace indicada, pero esa direccion no coincide con la interfaz del enrutador.",
    RUTA_NO_ENCONTRADA: "El enrutador no encontro una ruta valida hacia la red donde esta PC2.",
    GATEWAY_DESTINO_FORMATO_INVALIDO: "PC2 recibio la solicitud, pero su puerta de enlace no tiene un formato valido para enviar la respuesta.",
    GATEWAY_DESTINO_FUERA_DE_RED: "PC2 recibio la solicitud, pero su puerta de enlace esta fuera de la red local.",
    GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER: "PC2 recibio la solicitud, pero envio la respuesta a una direccion que no corresponde a Router1 eth1.",
    IP_ORIGEN_INVALIDA: "La IP de origen no tiene un formato valido para la simulacion.",
    IP_DESTINO_INVALIDA: "La IP de destino no tiene un formato valido para la simulacion.",
    MASCARA_INVALIDA: "Una mascara no permite calcular correctamente la pertenencia de red.",
    TRANSPORTE_INVALIDO: "El protocolo debe ser TCP, UDP o ICMP.",
    PUERTO_INVALIDO: "El puerto debe ser numerico y estar dentro del rango 1-65535.",
    IP_HOST_NO_UTILIZABLE: "Una IP asignada corresponde a una direccion de red o de broadcast.",
    IP_DUPLICADA: "Dos equipos o interfaces intentan utilizar la misma direccion IP.",
    MASCARAS_INCOHERENTES: "Una PC y la interfaz del router conectada a su LAN tienen mascaras diferentes.",
    REDES_SUPERPUESTAS: "Las redes de origen y destino se superponen y no forman dos LAN enrutables distintas.",
    MISMA_RED: "La topologia esperaba enrutar entre redes distintas, pero origen y destino quedaron en la misma red.",
    PRECHECK_FAILED: "La simulacion detecto un problema antes de procesar el protocolo.",
    ARP_TIMEOUT_GATEWAY: "PC1 no pudo resolver la direccion de la puerta de enlace mediante ARP.",
    TCP_TIMEOUT: "No se completo la conexion TCP.",
    TCP_RST: "PC2 fue alcanzado, pero rechazo la conexion porque no hay un servicio escuchando en ese puerto TCP.",
    DNS_TIMEOUT: "No llego una respuesta DNS.",
    DHCP_TIMEOUT: "No se recibio una oferta del servidor DHCP didactico.",
    ICMP_TIMEOUT: "PC2 no respondio la solicitud Echo Request."
  };

  return explanations[transition.symbol] ?? "Esta transicion representa la condicion exacta que llevo al rechazo.";
}

function construirRecomendaciones(
  reason: string,
  failedTransition: TransicionAutomata | null,
  request: SolicitudSimulacion
): string[] {
  const normalizedReason = reason.toLowerCase();
  const symbol = failedTransition?.symbol ?? "";

  if (symbol === "TCP_RST") {
    return [
      `Iniciar o habilitar en PC2 el servicio que deberia escuchar el puerto ${request.packet.destinationPort}.`,
      "Confirmar que la aplicacion este vinculada a la interfaz de red correcta.",
      "Verificar reglas locales de seguridad si el servicio esta iniciado pero el puerto continua rechazando conexiones."
    ];
  }

  if (symbol === "ICMP_TIMEOUT") {
    return [
      "Confirmar que PC2 sea alcanzable y permita responder solicitudes ICMP.",
      "Revisar la ruta de retorno desde PC2 hacia PC1.",
      "Comparar el recorrido con el caso ICMP aceptado que finaliza en Echo Reply."
    ];
  }

  if (symbol === "DHCP_TIMEOUT") {
    return [
      "Confirmar que Router1 actue como servidor DHCP didactico.",
      "Revisar que PC1 pueda difundir DHCP Discover por Switch1.",
      "Comprobar la secuencia Discover, Offer, Request y ACK en el automata."
    ];
  }

  if (
    normalizedReason.includes("pc2 recibio") ||
    normalizedReason.includes("retorno") ||
    symbol.startsWith("GATEWAY_DESTINO")
  ) {
    return [
      `La puerta de enlace de PC2 debe coincidir con eth1 (${request.router.eth1.ip}).`,
      "Revisar que PC2, su gateway y Router1 eth1 pertenezcan a la misma red.",
      "Recordar que la solicitud puede llegar a PC2 aunque la respuesta no pueda regresar a PC1."
    ];
  }

  if (
    normalizedReason.includes("gateway") ||
    normalizedReason.includes("puerta de enlace") ||
    symbol.includes("GATEWAY") ||
    symbol === "ARP_TIMEOUT_GATEWAY"
  ) {
    return [
      `PC1 debe tener como puerta de enlace una IP alcanzable desde ${request.pc1.ip}/${request.pc1.mask}.`,
      `Si el paquete sale por el enrutador, la puerta de enlace de PC1 deberia coincidir con eth0 (${request.router.eth0.ip}).`,
      "Revisar que la mascara de PC1 y la mascara de eth0 representen la misma red local."
    ];
  }

  if (symbol.includes("RUTA")) {
    return [
      `La puerta de enlace de PC2 deberia coincidir con eth1 (${request.router.eth1.ip}).`,
      "Revisar que PC2 y eth1 pertenezcan a la misma red.",
      "Confirmar que el enrutador tenga una interfaz valida hacia la red destino."
    ];
  }

  if (normalizedReason.includes("puerto") || symbol === "PUERTO_INVALIDO" || symbol === "TRANSPORTE_INVALIDO") {
    return [
      "Seleccionar TCP, UDP o ICMP como protocolo.",
      "Ingresar un puerto entre 1 y 65535 para TCP/UDP; ICMP no utiliza puerto."
    ];
  }

  if (normalizedReason.includes("ip") || normalizedReason.includes("mascara") || symbol.includes("IP_") || symbol === "MASCARA_INVALIDA") {
    return [
      "Revisar que todas las IP tengan cuatro octetos entre 0 y 255.",
      "Usar una mascara valida y contigua, por ejemplo 255.255.255.0.",
      "Evitar dejar campos vacios en PC1, PC2 o enrutador."
    ];
  }

  if (symbol.includes("TCP")) {
    return [
      "Revisar que el transporte TCP corresponda al puerto elegido.",
      "Confirmar que el destino pueda completar el intercambio SYN, SYN-ACK y ACK.",
      "Verificar que no haya un error de red previo que impida llegar al destino."
    ];
  }

  if (symbol.includes("DNS")) {
    return [
      "Revisar que el transporte y el puerto coincidan con el protocolo esperado.",
      "Confirmar que el destino o servicio pueda responder.",
      "Mirar el automata de protocolo para ver en que intercambio se interrumpio."
    ];
  }

  return [
    "Abrir el automata de red para ver el estado exacto donde se produjo el rechazo.",
    "Abrir el automata de protocolo para confirmar si el problema ocurrio antes o despues del transporte.",
    "Comparar los valores de PC1, PC2 y el enrutador con la topologia esperada."
  ];
}

function construirValoresRelevantes(request: SolicitudSimulacion) {
  return [
    { label: "PC1", value: `${request.pc1.ip} / ${request.pc1.mask}` },
    { label: "Puerta de enlace PC1", value: request.pc1.gateway },
    { label: "Enrutador eth0", value: `${request.router.eth0.ip} / ${request.router.eth0.mask}` },
    { label: "PC2", value: `${request.pc2.ip} / ${request.pc2.mask}` },
    { label: "Puerta de enlace PC2", value: request.pc2.gateway },
    { label: "Enrutador eth1", value: `${request.router.eth1.ip} / ${request.router.eth1.mask}` },
    {
      label: "Paquete",
      value:
        request.packet.transport === "ICMP"
          ? "ICMP (sin puerto)"
          : `${request.packet.transport} puerto ${request.packet.destinationPort || "-"}`
    },
    {
      label: "Servicio destino",
      value:
        request.packet.destinationService === "TCP_PORT_CLOSED"
          ? "Puerto TCP cerrado"
          : request.packet.destinationService === "ICMP_TIMEOUT"
            ? "ICMP sin respuesta"
            : "Disponible"
    }
  ];
}
