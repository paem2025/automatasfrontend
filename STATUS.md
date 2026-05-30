# Estado del proyecto (frontend)

Fecha de verificacion: 2026-05-30

## Estado general

- Frontend funcional en React + Vite + TypeScript.
- Build de produccion verificado con `npm run build` (OK).
- Flujo principal implementado: configuracion, simulacion, reproduccion, resultado, pasos y trazas.
- Exportes implementados: reporte `JSON` y `TXT`.

## Integracion

- Endpoint esperado: `POST /api/simulate`.
- URL backend configurable por `VITE_API_BASE_URL`.
- Modo demo local disponible con `VITE_USE_MOCK=true`.

## Entrega tecnica

- Dependencias instaladas (`node_modules` presente).
- Build generado (`dist` presente).
- Archivo de variables ejemplo: `.env.example`.
- Repositorio Git inicializado en esta carpeta (pendiente de confirmar commit).

## Pendientes opcionales (recomendado)

- Agregar tests automaticos (unitarios e integracion UI).
- Definir pipeline CI (build + lint + tests).
- Conectar y validar punta a punta contra `automatasbackend`.
