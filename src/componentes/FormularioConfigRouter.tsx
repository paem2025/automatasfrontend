import { ConfiguracionEnrutador } from "../tipos/simulacion";

interface PropiedadesFormularioConfigEnrutador {
  config: ConfiguracionEnrutador;
  onChange: (config: ConfiguracionEnrutador) => void;
  errors?: {
    eth0?: {
      ip?: string;
      mask?: string;
    };
    eth1?: {
      ip?: string;
      mask?: string;
    };
  };
}

type CampoEnrutador = "ip" | "mask";

export default function FormularioConfigRouter({ config, onChange, errors }: PropiedadesFormularioConfigEnrutador) {
  const updateInterface = (iface: "eth0" | "eth1", field: CampoEnrutador, value: string) => {
    onChange({
      ...config,
      [iface]: {
        ...config[iface],
        [field]: value
      }
    });
  };

  return (
    <section className="config-card">
      <h3>Enrutador 1</h3>

      <fieldset className="router-fieldset">
        <legend>Interfaz eth0</legend>
        <label>
          IP
          <input
            type="text"
            value={config.eth0.ip}
            onChange={(event) => updateInterface("eth0", "ip", event.target.value)}
            placeholder="192.168.1.1"
            aria-invalid={Boolean(errors?.eth0?.ip)}
            aria-describedby={errors?.eth0?.ip ? "router-eth0-ip-error" : undefined}
            className={errors?.eth0?.ip ? "field-invalid" : undefined}
          />
          {errors?.eth0?.ip && (
            <span id="router-eth0-ip-error" className="field-error">
              {errors.eth0.ip}
            </span>
          )}
        </label>
        <label>
          Mascara
          <input
            type="text"
            value={config.eth0.mask}
            onChange={(event) => updateInterface("eth0", "mask", event.target.value)}
            placeholder="255.255.255.0"
            aria-invalid={Boolean(errors?.eth0?.mask)}
            aria-describedby={errors?.eth0?.mask ? "router-eth0-mask-error" : undefined}
            className={errors?.eth0?.mask ? "field-invalid" : undefined}
          />
          {errors?.eth0?.mask && (
            <span id="router-eth0-mask-error" className="field-error">
              {errors.eth0.mask}
            </span>
          )}
        </label>
      </fieldset>

      <fieldset className="router-fieldset">
        <legend>Interfaz eth1</legend>
        <label>
          IP
          <input
            type="text"
            value={config.eth1.ip}
            onChange={(event) => updateInterface("eth1", "ip", event.target.value)}
            placeholder="10.0.0.1"
            aria-invalid={Boolean(errors?.eth1?.ip)}
            aria-describedby={errors?.eth1?.ip ? "router-eth1-ip-error" : undefined}
            className={errors?.eth1?.ip ? "field-invalid" : undefined}
          />
          {errors?.eth1?.ip && (
            <span id="router-eth1-ip-error" className="field-error">
              {errors.eth1.ip}
            </span>
          )}
        </label>
        <label>
          Mascara
          <input
            type="text"
            value={config.eth1.mask}
            onChange={(event) => updateInterface("eth1", "mask", event.target.value)}
            placeholder="255.255.255.0"
            aria-invalid={Boolean(errors?.eth1?.mask)}
            aria-describedby={errors?.eth1?.mask ? "router-eth1-mask-error" : undefined}
            className={errors?.eth1?.mask ? "field-invalid" : undefined}
          />
          {errors?.eth1?.mask && (
            <span id="router-eth1-mask-error" className="field-error">
              {errors.eth1.mask}
            </span>
          )}
        </label>
      </fieldset>
    </section>
  );
}
