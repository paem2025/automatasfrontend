import { PacketConfig, TransportProtocol } from "../types/simulation";

interface FormularioPaqueteProps {
  config: PacketConfig;
  onChange: (config: PacketConfig) => void;
  errors?: {
    transport?: string;
    destinationPort?: string;
  };
}

export default function FormularioPaquete({ config, onChange, errors }: FormularioPaqueteProps) {
  const updateTransport = (transport: TransportProtocol) => {
    onChange({
      transport,
      destinationPort: transport === "ICMP" ? "" : config.destinationPort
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
        Puerto destino
        <input
          type="number"
          min={0}
          max={65535}
          value={config.destinationPort}
          onChange={(event) => updatePort(event.target.value)}
          placeholder="443"
          disabled={config.transport === "ICMP"}
          aria-invalid={Boolean(errors?.destinationPort)}
          aria-describedby={errors?.destinationPort ? "packet-port-error" : undefined}
          className={errors?.destinationPort ? "field-invalid" : undefined}
        />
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
