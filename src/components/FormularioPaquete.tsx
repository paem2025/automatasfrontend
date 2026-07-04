import { PacketConfig, TransportProtocol } from "../types/simulation";

interface PortOption {
  value: string;
  label: string;
}

const PORT_OPTIONS: Record<Exclude<TransportProtocol, "ICMP">, PortOption[]> = {
  TCP: [
    { value: "443", label: "HTTPS - 443" },
    { value: "80", label: "HTTP - 80" },
    { value: "22", label: "SSH - 22" },
    { value: "25", label: "SMTP - 25" },
    { value: "53", label: "DNS - 53" },
    { value: "21", label: "FTP - 21" },
    { value: "20", label: "FTP-DATA - 20" },
    { value: "110", label: "POP3 - 110" },
    { value: "143", label: "IMAP - 143" }
  ],
  UDP: [
    { value: "53", label: "DNS - 53" },
    { value: "67", label: "DHCP servidor - 67" },
    { value: "68", label: "DHCP cliente - 68" },
    { value: "69", label: "TFTP - 69" },
    { value: "123", label: "NTP - 123" }
  ]
};

interface FormularioPaqueteProps {
  config: PacketConfig;
  onChange: (config: PacketConfig) => void;
  errors?: {
    transport?: string;
    destinationPort?: string;
  };
}

export default function FormularioPaquete({ config, onChange, errors }: FormularioPaqueteProps) {
  const portOptions = getPortOptions(config.transport, config.destinationPort);

  const updateTransport = (transport: TransportProtocol) => {
    onChange({
      transport,
      destinationPort: getPortForTransport(transport, config.destinationPort)
    });
  };

  const updatePort = (destinationPort: string) => {
    onChange({
      ...config,
      destinationPort
    });
  };

  return (
    <section className="config-card">
      <h3>Paquete</h3>
      <label>
        Transporte
        <select
          value={config.transport}
          onChange={(event) => updateTransport(event.target.value as TransportProtocol)}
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
      <label>
        Servicio / puerto destino
        <select
          value={config.destinationPort}
          onChange={(event) => updatePort(event.target.value)}
          disabled={config.transport === "ICMP"}
          aria-invalid={Boolean(errors?.destinationPort)}
          aria-describedby={errors?.destinationPort ? "packet-port-error" : undefined}
          className={errors?.destinationPort ? "field-invalid" : undefined}
        >
          {config.transport === "ICMP" ? (
            <option value="">No aplica</option>
          ) : (
            portOptions.map((option) => (
              <option key={`${config.transport}-${option.value}`} value={option.value}>
                {option.label}
              </option>
            ))
          )}
        </select>
        {errors?.destinationPort && (
          <span id="packet-port-error" className="field-error">
            {errors.destinationPort}
          </span>
        )}
      </label>
      {config.transport === "ICMP" && (
        <p className="inline-note">ICMP no usa puerto de destino.</p>
      )}
    </section>
  );
}

function getPortOptions(transport: TransportProtocol, currentPort: string): PortOption[] {
  if (transport === "ICMP") {
    return [];
  }

  const options = PORT_OPTIONS[transport];
  if (!currentPort || options.some((option) => option.value === currentPort)) {
    return options;
  }

  return [...options, { value: currentPort, label: `Puerto actual - ${currentPort}` }];
}

function getPortForTransport(transport: TransportProtocol, currentPort: string): string {
  if (transport === "ICMP") {
    return "";
  }

  const options = PORT_OPTIONS[transport];
  return options.some((option) => option.value === currentPort) ? currentPort : options[0].value;
}
