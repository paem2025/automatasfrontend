# Simulador de Automatas de Red - Frontend

Frontend educativo para visualizar una topologia de red, simular el envio de
paquetes y explicar el recorrido mediante automatas finitos.

## Requisitos previos

- Node.js 20.19 o superior. Tambien sirve Node.js 22.12 o superior.
- npm.
- Backend corriendo en `http://localhost:8080`, salvo que se use modo mock.

## Tecnologias

- React
- TypeScript
- Vite
- Axios
- CSS en `src/estilos.css`
- LocalStorage para conservar configuracion

## Puertos

- Frontend: `http://localhost:3000`
- Backend esperado: `http://localhost:8080`

## Instalacion desde cero

```bash
npm install
```

Crear el archivo de entorno a partir del ejemplo:

```bash
cp .env.example .env
```

En Windows PowerShell tambien se puede usar:

```powershell
Copy-Item .env.example .env
```

Valores recomendados:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_USE_MOCK=false
```

- `VITE_API_BASE_URL`: URL base del backend.
- `VITE_USE_MOCK`: si vale `true`, usa una simulacion local sin backend.

## Ejecucion

Modo desarrollo:

```bash
npm run dev
```

El servidor de Vite debe abrirse en:

```text
http://localhost:3000
```

Build de produccion:

```bash
npm run build
```

Vista previa del build:

```bash
npm run preview
```

## Levantar el proyecto completo

1. Abrir una terminal en `automatasbackend`.
2. Ejecutar `npm install`, crear `.env` y levantar `npm run dev`.
3. Abrir otra terminal en `automatasfrontend`.
4. Ejecutar `npm install`, crear `.env` y levantar `npm run dev`.
5. Entrar a `http://localhost:3000`.

Si no se quiere levantar el backend, configurar en el frontend:

```env
VITE_USE_MOCK=true
```

Ese modo sirve para mostrar la interfaz sin servicio HTTP real.

## Estructura principal

```text
src/
  componentes/
    PaginaSimulador.tsx
    DiagramaRed.tsx
    ResultadoSimulacion.tsx
    RecorridoAutomata.tsx
    GrafoAutomata.tsx
    AutomataResultadoFormal.tsx
    ReproduccionTransiciones.tsx
    LineaTiempoPasos.tsx
    ModalEmergente.tsx
  datos/
    configuracionPredeterminada.ts
    cuadrosReproduccion.ts
  recursos/
    dispositivos/
  servicios/
    apiSimulacion.ts
  tipos/
    simulacion.ts
    validacionFormulario.ts
  utilidades/
    aceptacionAutomata.ts
    etiquetasVisuales.ts
    validarEntradaSimulacion.ts
  Aplicacion.tsx
  principal.tsx
  estilos.css
```

## Flujo de uso

1. El usuario configura PC1, PC2, Router1 y paquete.
2. El frontend comprueba los campos obligatorios y envia los valores al simulador.
3. Al presionar `Simular paquete`, se envia un `POST /api/simulate`.
4. El backend responde con resultado, pasos, protocolo y automatas.
5. El frontend muestra:
   - topologia de red
   - resumen del resultado
   - reproduccion de transiciones
   - recorrido del paquete
   - pasos explicados
   - automata de red
   - automata de protocolo
   - vista formal
   - transiciones hacia rechazo

## ¿Qué pasa si crece la red?

Desde el centro de control se abre una proyección matemática independiente de la simulación.
PC1 es el único origen y no se incluye entre las PCs de las subredes de destino:
una prueba representa un par (destino, servicio), no un paquete ni un salto.
Comprobar **todos** los pares exige D × S pruebas; con un número fijo de servicios el costo es lineal en D.
El recorrido inicial permite seleccionar 1, 50 y 100 subredes IPv4: primero /24, luego /16.
Suponiendo ocupación completa y reservando red, broadcast y un gateway por subred, se obtienen
253 o 65.533 PCs por subred, respectivamente. Con HTTPS, 50 subredes requieren 12.650 o
3.276.650 pruebas; al agregar DNS, ambos totales se duplican. Las barras muestran pruebas,
no tiempo. Para cada prefijo, el eje va de cero al costo de 100 subredes con tres servicios;
por eso duplicar los servicios duplica el largo de las barras. El eje cambia al elegir otro
prefijo: para comparar /24 y /16 se muestran ambos totales bajo la misma hipótesis de ocupación.
Si la lista de PCs no cambia, cambiar la máscara no agrega pruebas.
«Simular paquete» evalúa una comunicación de PC1 a PC2. La proyección cuenta el costo
de revisar todos los pares de destinos y servicios, sin ejecutar esas simulaciones.

Una lista conocida de 255 PCs exige el mismo número de pruebas en IPv4 e IPv6. Recorrer
todas las direcciones de una IPv6 /64 es una tarea distinta: hay 2⁶⁴ candidatas, no necesariamente
equipos instalados. Los conteos usan enteros exactos y no se enumeran direcciones ni se envían solicitudes.
El tiempo mostrado supone pruebas secuenciales de 100 ms; no es una medición de la red.

## Conexion con backend

El archivo `src/servicios/apiSimulacion.ts` centraliza la comunicacion HTTP.

Endpoint usado:

```text
POST {VITE_API_BASE_URL}/api/simulate
```

Request:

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

Respuesta esperada:

- `delivered`
- `resultLabel`
- `reachedPath`
- `fullPath`
- `detectedProtocol`
- `reason`
- `steps`
- `networkAutomata`
- `networkAutomataTrace`
- `protocolAutomata`
- `protocolAutomataTrace`

## Automatas en pantalla

La interfaz separa tres conceptos para evitar confusiones:

- **Recorrido ejecutado**: muestra solo el camino real de la simulacion.
- **Automata completo**: muestra todos los estados y transiciones posibles.
- **Tabla delta**: muestra la funcion de transicion formal.

El sistema trabaja con dos automatas:

### Automata de red

Valida configuracion y enrutamiento:

```text
Inicio red -> IP origen -> IP destino -> Mascaras -> Transporte -> Puerto -> LAN diferentes -> Puerta enlace -> Ruta -> Entregado
```

Tambien puede ir al estado de `Rechazo permanente` cuando falla una validacion.
El unico estado perteneciente a `F` es el estado de entrega.

### Automata de protocolo

Explica el comportamiento del protocolo detectado:

- TCP / HTTP / HTTPS y tratamiento generico para otros puertos.
- UDP / DNS, DHCP en puertos 67/68 y tratamiento generico para otros puertos.
- ICMP sin puerto, con Echo Request, Echo Reply y escenario de timeout.

La aplicacion infiere los protocolos de aplicacion a partir de los puertos
convencionales. Esta regla es didactica y no inspecciona el contenido real del paquete.

## Pantallas y componentes

- `PaginaSimulador`: pantalla principal y estado general.
- `DiagramaRed`: visualizacion de la topologia PC1, Switch1, Router1, Switch2, PC2.
- `FormularioConfigPc`: configuracion de cada PC.
- `FormularioConfigRouter`: configuracion del router.
- `FormularioPaquete`: TCP/UDP con puerto e ICMP sin puerto; incluye DNS, DHCP y escenarios de respuesta.
- `ResultadoSimulacion`: resumen de exito o error.
- `RecorridoAutomata`: tabs de diagrama, vista formal, tabla delta y recorrido.
- `GrafoAutomata`: dibujo de nodos, estados y transiciones.
- `AutomataResultadoFormal`: definicion formal y tabla delta.
- `ExplicacionError`: detalle pedagogico de fallas.
- `ReproduccionTransiciones`: reproduccion paso a paso.
- `LineaTiempoPasos`: pasos textuales del proceso.
- `ModalEmergente`: modales accesibles.

## Validacion y separacion de responsabilidades

Antes de llamar al backend, el frontend solo comprueba:

- campos obligatorios
- transporte seleccionado
- puerto presente para `TCP` y `UDP`; para `ICMP` no aplica

El backend y los automatas realizan las validaciones que deben formar parte de
la traza educativa:

- formato y rango IPv4
- mascara contigua
- IP de red o broadcast
- direcciones duplicadas
- coherencia de mascaras por LAN
- redes superpuestas
- gateway e interfaces del router
- transporte y rango de puerto
- ruta directamente conectada

## Modo mock

Con:

```env
VITE_USE_MOCK=true
```

el frontend usa una simulacion local. Este modo sirve para mostrar la interfaz
sin backend, pero el modo recomendado para uso real es:

```env
VITE_USE_MOCK=false
```

## Exportacion

La app permite exportar el resultado en TXT.

El reporte incluye configuracion, resultado, pasos y trazas de automatas.

## Verificacion

```bash
npm test
npm run lint
npm run build
npm audit --audit-level=moderate
```

Las pruebas, el lint, la compilación y la auditoría de dependencias son controles
distintos. Consultar sus resultados actuales al ejecutar estos comandos; una
compilación correcta no implica ausencia de avisos de seguridad en dependencias.
La conexión esperada con el backend es `http://localhost:8080`.

## Archivos para Git

Subir al repositorio:

- `src/`
- `index.html`
- `package.json`
- `package-lock.json`
- `tsconfig*.json`
- `vite.config.ts`
- `.env.example`
- `.gitignore`
- `README.md`
- `STATUS.md`

No subir:

- `node_modules/`
- `dist/`
- `.env`
- archivos locales o temporales

## Nota de estilo

La interfaz usa una estetica oscura inspirada en herramientas visuales modernas,
con paneles, modales, nodos, transiciones y explicaciones separadas para que el
sistema no parezca una pagina plana de ejercicios.

## Reducibilidad: verificar modelo

Después de una simulación, **Verificar modelo** compara el AFD de red de la
respuesta con una copia renombrada o una variante que acepta indebidamente un
gateway de retorno incorrecto. La segunda introduce un defecto deliberado en
una copia: cambia una transición de qError a qFinal, conservando Q, Σ y F; no
modifica el modelo original ni simula de nuevo la red.
La comparación sólo se ejecuta al presionar **Comparar**. Una búsqueda en el
autómata producto decide equivalencia por vaciedad de la diferencia simétrica y,
si encuentra una diferencia, devuelve una palabra testigo con ambos recorridos.

La explicación matemática, el alcance de las variantes y los archivos del código están en
[docs/reducibilidad.md](docs/reducibilidad.md).

## Otros ejercicios de Teoría de la Computación

Se conservan los accesos a **Complejidad: Dijkstra vs fuerza bruta** y
**¿Qué pasa si crece la red?**. Son ejercicios
separados de la topología principal: no vuelven a ejecutar la simulación de red,
no alteran sus autómatas y no envían paquetes reales.

Los supuestos, las cuentas y las conclusiones que sí se pueden defender están
documentados en [docs/teoria-computacion.md](docs/teoria-computacion.md).

El ejemplo de rutas usa costos enteros no negativos y registra las decisiones
de cada ronda de Dijkstra. **Ver rondas de Dijkstra** muestra el vértice fijado,
su distancia y las mejoras; **Mostrar resultado** permite saltar la animación.
Los contadores son inspecciones y sumas, no tiempos de CPU. La búsqueda
exhaustiva real está limitada a nueve vértices; para tamaños mayores se calculan
fórmulas, sin enumerar sus caminos.
