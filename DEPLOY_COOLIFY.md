# Despliegue del frontend en Coolify

Este repo se despliega como una app independiente con Dockerfile.

## Configuracion

- Build pack: Dockerfile
- Puerto interno: `80`
- Base directory: raiz del repo `automatasfrontend`

## Variable importante

Configurar en Coolify:

```env
API_PROXY_PASS=https://URL-PUBLICA-DEL-BACKEND
VITE_USE_MOCK=false
```

Ejemplo:

```env
API_PROXY_PASS=https://automatasbackend.tudominio.com
```

La app React llama a `/api/simulate` en el mismo dominio del frontend. Nginx
recibe esa llamada y la reenvia al backend configurado en `API_PROXY_PASS`.

No hace falta configurar `VITE_API_BASE_URL` si se usa este proxy de Nginx.

## Prueba despues del deploy

Abrir:

```text
https://URL-DEL-FRONTEND/api/health
```

Debe devolver JSON con:

```json
{
  "ok": true
}
```
