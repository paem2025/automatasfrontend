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
    { value: "67", label: "DHCP mediante Relay - 67" }
  ]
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
        Transporte
        <select
          value={config.transport}
          onChange={(event) => updateTransport(event.target.value as ProtocoloTransporte)}
          aria-invalid={Boolean(errors?.transport)}
          aria-describedby={errors?.transport ? "packet-transport-error" : undefined}
          className={errors?.transport ? "field-invalid" : undefined}
        >
          <option value="TCP">TCP</option>
          <option value="UDP">UDP</option>
        </select>
        {errors?.transport && (
          <span id="packet-transport-error" className="field-error">
            {errors.transport}
          </span>
        )}
      </label>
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
      {config.transport === "UDP" && config.destinationPort === "67" && (
        <label>
          Estado del servidor DHCP
          <select
            value={config.destinationService}
            onChange={(event) =>
              updateDestinationService(event.target.value as EstadoServicioDestino)
            }
          >
            <option value="AVAILABLE">Disponible / responde DHCPOFFER</option>
            <option value="DHCP_NO_RESPONSE">Sin respuesta / tiempo de espera</option>
          </select>
          <span className="field-help">
            PC1 comienza sin IP y Router1 funciona como DHCP Relay. La solicitud usa
            UDP 67 y la respuesta vuelve al cliente por UDP 68.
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
  return options.some((option) => option.value === currentPort) ? currentPort : options[0].value;
}
