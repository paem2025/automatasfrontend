import pcThumb from "../assets/devices/pc-thumb.png";
import routerThumb from "../assets/devices/router-thumb.png";
import switchThumb from "../assets/devices/switch-thumb.png";

interface TarjetaDispositivoProps {
  title: string;
  lines: string[];
  status: "neutral" | "ok" | "active" | "error";
  showPacket: boolean;
  deviceType: "pc" | "switch" | "router";
}

const DEVICE_ICON_BY_TYPE = {
  pc: pcThumb,
  switch: switchThumb,
  router: routerThumb
} as const;

export default function TarjetaDispositivo({ title, lines, status, showPacket, deviceType }: TarjetaDispositivoProps) {
  const iconSrc = DEVICE_ICON_BY_TYPE[deviceType];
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
