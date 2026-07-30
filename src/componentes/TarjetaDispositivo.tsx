import pcThumb from "../recursos/dispositivos/pc-thumb.png";
import routerThumb from "../recursos/dispositivos/router-thumb.png";
import switchThumb from "../recursos/dispositivos/switch-thumb.png";

interface PropiedadesTarjetaDispositivo {
  title: string;
  lines: string[];
  status: "neutral" | "ok" | "active" | "error";
  showPacket: boolean;
  deviceType: "pc" | "switch" | "router";
}

const ICONO_POR_TIPO_DISPOSITIVO = {
  pc: pcThumb,
  switch: switchThumb,
  router: routerThumb
} as const;

export default function TarjetaDispositivo({ title, lines, status, showPacket, deviceType }: PropiedadesTarjetaDispositivo) {
  const iconSrc = ICONO_POR_TIPO_DISPOSITIVO[deviceType];
  const iconAlt = `${title} icono`;

  return (
    <article className={`device-card device-${status}`}>
      {showPacket && <span className="packet-token">DATO</span>}
      <div className="device-title-row">
        <img className={`device-photo device-${deviceType}-photo`} src={iconSrc} alt={iconAlt} />
        <h3>{title}</h3>
      </div>
      <div className="device-lines">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </article>
  );
}
