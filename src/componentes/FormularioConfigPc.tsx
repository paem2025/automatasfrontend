import { ConfiguracionPc } from "../tipos/simulacion";

interface PropiedadesFormularioConfigPc {
  title: string;
  config: ConfiguracionPc;
  onChange: (config: ConfiguracionPc) => void;
  errors?: {
    ip?: string;
    mask?: string;
    gateway?: string;
  };
}

export default function FormularioConfigPc({ title, config, onChange, errors }: PropiedadesFormularioConfigPc) {
  const keyPrefix = title.toLowerCase();

  const updateField = (field: keyof ConfiguracionPc, value: string) => {
    onChange({
      ...config,
      [field]: value
    });
  };

  return (
    <section className="config-card">
      <h3>{title}</h3>
      <label>
        IP
        <input
          type="text"
          value={config.ip}
          onChange={(event) => updateField("ip", event.target.value)}
          placeholder="192.168.1.10"
          aria-invalid={Boolean(errors?.ip)}
          aria-describedby={errors?.ip ? `${keyPrefix}-ip-error` : undefined}
          className={errors?.ip ? "field-invalid" : undefined}
        />
        {errors?.ip && (
          <span id={`${keyPrefix}-ip-error`} className="field-error">
            {errors.ip}
          </span>
        )}
      </label>
      <label>
        Mascara
        <input
          type="text"
          value={config.mask}
          onChange={(event) => updateField("mask", event.target.value)}
          placeholder="255.255.255.0"
          aria-invalid={Boolean(errors?.mask)}
          aria-describedby={errors?.mask ? `${keyPrefix}-mask-error` : undefined}
          className={errors?.mask ? "field-invalid" : undefined}
        />
        {errors?.mask && (
          <span id={`${keyPrefix}-mask-error`} className="field-error">
            {errors.mask}
          </span>
        )}
      </label>
      <label>
        Puerta de enlace
        <input
          type="text"
          value={config.gateway}
          onChange={(event) => updateField("gateway", event.target.value)}
          placeholder="192.168.1.1"
          aria-invalid={Boolean(errors?.gateway)}
          aria-describedby={errors?.gateway ? `${keyPrefix}-gateway-error` : undefined}
          className={errors?.gateway ? "field-invalid" : undefined}
        />
        {errors?.gateway && (
          <span id={`${keyPrefix}-gateway-error`} className="field-error">
            {errors.gateway}
          </span>
        )}
      </label>
    </section>
  );
}
