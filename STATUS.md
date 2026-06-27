# Estado del proyecto frontend

Fecha de verificacion: 2026-06-08

## Estado general

- Frontend funcional en React + Vite + TypeScript.
- Build de produccion verificado con `npm run build`.
- Comunicacion HTTP implementada con Axios.
- Backend esperado en `http://localhost:8080`.
- Frontend esperado en `http://localhost:3000`.
- Modo mock disponible con `VITE_USE_MOCK=true`.

## Flujo implementado

- Configuracion de PC1, PC2, Router1 y paquete.
- Validacion previa de IP, mascara, gateway, transporte y puerto.
- Simulacion contra `POST /api/simulate`.
- Visualizacion de topologia.
- Resultado de entrega o rechazo.
- Pasos pedagogicos.
- Recorrido de automata de red.
- Recorrido de automata de protocolo.
- Vista formal de automatas.
- Tabla delta separada.
- Modal de automata completo.
- Panel de transiciones hacia rechazo.
- Exportacion JSON y TXT.

## Integracion verificada

- `GET /api/health`: backend activo.
- `POST /api/simulate`: devuelve resultado y automatas.
- MySQL conectado desde backend a `automataslab`.
- Historial disponible desde `GET /api/simulations?limit=20`.

## Verificacion tecnica

- Frontend `npm run build`: OK.
- Frontend `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Backend `npm test`: 17 tests OK.
- Backend `npm run build`: OK.
- Backend `npm audit --audit-level=moderate`: 0 vulnerabilidades.

## Pendientes opcionales

- Agregar tests automaticos de UI.
- Agregar pipeline CI.
- Migrar estilos a Tailwind si se decide cambiar la base visual actual.
