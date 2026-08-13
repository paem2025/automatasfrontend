import { EstadoServicioDestino, ConfiguracionPaquete, ProtocoloTransporte } from "../tipos/simulacion";

interface OpcionPuerto {
  value: string;
  label: string;
}

const OPCIONES_PUERTO: Record<ProtocoloTransporte, OpcionPuerto[]> = {
  TCP: [
    { value: "443", label: "HTTPS - 443" },
    { value: "80", label: "HTTP - 80" }
  ],
  UDP: [
    { value: "53", label: "DNS - 53" },
    { value: "67", label: "DHCP servidor - 67" },
    { value: "68", label: "DHCP cliente - 68" }
  ],
  ICMP: []
};

interface PropiedadesFormularioPaquete {
  config: ConfiguracionPaquete;
  onChange: (config: ConfiguracionPaquete) => void;
  errors?: {
    transport?: string;
    destinationPort?: string;
  };
}

export default function FormularioPaquete({ config, onChange, errors }: PropiedadesFormularioPaquete) {
  const portOptions = obtenerOpcionesPuerto(config.transport, config.destinationPort);

  const updateTransport = (transport: ProtocoloTransporte) => {
    onChange({
      transport,
      destinationPort: obtenerPuertoParaTransporte(transport, config.destinationPort),
      destinationService: "AVAILABLE"
    });
  };

  const updatePort = (destinationPort: string) => {
    onChange({
      ...config,
      destinationPort,
      destinationService: "AVAILABLE"
    });
  };

  const updateDestinationService = (destinationService: EstadoServicioDestino) => {
    onChange({
      ...config,
      destinationService
    });
  };

  return (
    <section className="config-card">
      <h3>Paquete</h3>
      <label>
        Protocolo
        <select
          value={config.transport}
          onChange={(event) => updateTransport(event.target.value as ProtocoloTransporte)}
          aria-invalid={Boolean(errors?.transport)}
          aria-describedby={errors?.transport ? "packet-transport-error" : undefined}
          className={errors?.transport ? "field-invalid" : undefined}
        >
          <option value="TCP">TCP</option>
          <option value="UDP">UDP</option>
          <option value="ICMP">ICMP</option>
        </select>
        {errors?.transport && (
          <span id="packet-transport-error" className="field-error">
            {errors.transport}
          </span>
        )}
      </label>
      {config.transport === "ICMP" ? (
        <div className="field-information">
          <strong>Puerto de destino: no aplica</strong>
          <span className="field-help">ICMP trabaja directamente sobre IP y no utiliza puertos TCP/UDP.</span>
        </div>
      ) : (
        <label>
          Servicio / puerto destino
          <select
            value={config.destinationPort}
            onChange={(event) => updatePort(event.target.value)}
            aria-invalid={Boolean(errors?.destinationPort)}
            aria-describedby={errors?.destinationPort ? "packet-port-error" : undefined}
            className={errors?.destinationPort ? "field-invalid" : undefined}
          >
            {portOptions.map((option) => (
              <option key={`${config.transport}-${option.value}`} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors?.destinationPort && (
            <span id="packet-port-error" className="field-error">
              {errors.destinationPort}
            </span>
          )}
        </label>
      )}
      {config.transport === "TCP" && (
        <label>
          Estado del servicio destino
          <select
            value={config.destinationService}
            onChange={(event) =>
              updateDestinationService(event.target.value as EstadoServicioDestino)
            }
          >
            <option value="AVAILABLE">Disponible / puerto abierto</option>
            <option value="TCP_PORT_CLOSED">Puerto TCP cerrado (responde RST)</option>
          </select>
          <span className="field-help">
            Permite comprobar una falla de protocolo aunque PC2 sea alcanzable.
          </span>
        </label>
      )}
      {config.transport === "ICMP" && (
        <label>
          Respuesta ICMP
          <select
            value={config.destinationService}
            onChange={(event) => updateDestinationService(event.target.value as EstadoServicioDestino)}
          >
            <option value="AVAILABLE">Echo Reply recibido - acepta</option>
            <option value="ICMP_TIMEOUT">Sin respuesta (timeout) - rechaza</option>
          </select>
          <span className="field-help">
            Para el caso exitoso selecciona Echo Reply. El timeout simula que la red llega a PC2, pero no recibe respuesta ICMP.
          </span>
        </label>
      )}
    </section>
  );
}

function obtenerOpcionesPuerto(transport: ProtocoloTransporte, currentPort: string): OpcionPuerto[] {
  const options = OPCIONES_PUERTO[transport];
  if (!currentPort || options.some((option) => option.value === currentPort)) {
    return options;
  }

  return [...options, { value: currentPort, label: `Puerto actual - ${currentPort}` }];
}

function obtenerPuertoParaTransporte(transport: ProtocoloTransporte, currentPort: string): string {
  const options = OPCIONES_PUERTO[transport];
  if (transport === "ICMP") {
    return "";
  }
  return options.some((option) => option.value === currentPort) ? currentPort : options[0].value;
}
