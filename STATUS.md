# Estado del proyecto frontend

Fecha de verificacion: 2026-07-24

## Estado general

- Frontend funcional en React + Vite + TypeScript.
- Build de produccion verificado con `npm run build`.
- Comunicacion HTTP implementada con Axios.
- Backend esperado en `http://localhost:8080`.
- Frontend esperado en `http://localhost:3000`.
- Modo mock disponible con `VITE_USE_MOCK=true`.

## Flujo implementado

- Configuracion de PC1, PC2, Router1 y paquete.
- Control previo de campos obligatorios; las reglas de IP, mascara, gateway,
  transporte y puerto se resuelven dentro del automata para mostrar su rechazo.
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
- AFD total con estado de rechazo permanente y un unico conjunto de aceptacion.
- Validacion de IP de red/broadcast, duplicados, coherencia de mascaras y redes superpuestas.
- Exportacion JSON y TXT.

## Integracion verificada

- `GET /api/health`: backend activo.
- `POST /api/simulate`: devuelve resultado y automatas.
- Sin base de datos: la simulacion se calcula en memoria.

## Verificacion tecnica

- Frontend `npm test`: 21 tests OK.
- Frontend `npm run lint`: OK.
- Frontend `npm run build`: OK.
- Frontend `npm audit --audit-level=moderate`: 0 vulnerabilidades.
- Backend `npm test`: 28 tests OK.
- Backend `npm run build`: OK.
- Backend `npm audit --audit-level=moderate`: 0 vulnerabilidades.

## Pendientes opcionales

- Agregar tests automaticos de UI.
- Agregar pipeline CI.
- Migrar estilos a Tailwind si se decide cambiar la base visual actual.
