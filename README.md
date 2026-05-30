# RouteSim Automata Frontend

Frontend en React + Vite para visualizacion de topologia, simulacion de paquetes y recorrido de automatas.

## Puertos esperados

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8080`

## Ejecutar

1. `npm install`
2. Copiar `.env.example` a `.env`
3. `npm run dev`

## Variables de entorno

- `VITE_API_BASE_URL` (default sugerido: `http://localhost:8080`)
- `VITE_USE_MOCK` (`true` usa simulacion local, `false` usa backend real)

## Flujo principal

1. Abrir popup `Configurar red`.
2. Cargar configuracion manual o usar `Demo exito` / `Demo error`.
3. Presionar `Simular paquete`.
4. Revisar popups:
   - `Ver transiciones`
   - `Ver resultado`
   - `Ver pasos`
   - `Ver automatas`

## Funcionalidades destacadas

- Validacion fuerte antes de enviar al backend (IP, mascara, gateway, puerto).
- Persistencia de configuracion en `localStorage`.
- Reproductor visual de transiciones.
- Export de reporte a `JSON` y `TXT`.
- Popups accesibles con:
  - cierre por `Escape`
  - trap de foco con `Tab` / `Shift+Tab`

## Endpoint esperado

`POST /api/simulate`

Body JSON:

```json
{
  "pc1": { "ip": "192.168.1.10", "mask": "255.255.255.0", "gateway": "192.168.1.1" },
  "pc2": { "ip": "10.0.0.20", "mask": "255.255.255.0", "gateway": "10.0.0.1" },
  "router": {
    "eth0": { "ip": "192.168.1.1", "mask": "255.255.255.0" },
    "eth1": { "ip": "10.0.0.1", "mask": "255.255.255.0" }
  },
  "packet": { "transport": "TCP", "destinationPort": "443" }
}
```
