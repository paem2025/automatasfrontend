# Teoría de la Computación: preguntas, resultados y límites

Los módulos son experimentos distintos. Conviven con la simulación original de
PC1 → Switch1 → Router1 → Switch2 → PC2, sin alterar su topología, su API ni sus
AFD de red y protocolo. No envían tráfico de red real.

| Acceso | Pregunta | Qué se utiliza | Qué devuelve |
| --- | --- | --- | --- |
| Verificar modelo | ¿A y B aceptan las mismas palabras? | El AFD completo de red obtenido de una simulación y una variante en memoria | Equivalencia o una palabra testigo |
| Decidibilidad: bucle de ruteo | ¿Este modelo entrega, descarta o repite una configuración? | Un ejercicio separado PC1 → R1 → R2 → PC2, con rutas fijas | Llegada, TTL agotado o ciclo detectado por el observador |
| Complejidad: Dijkstra vs fuerza bruta | ¿Cómo cambia el trabajo al buscar el camino mínimo con dos algoritmos? | Un grafo completo, ponderado y con pesos positivos | El mismo costo mínimo y contadores definidos para cada algoritmo |
| ¿Qué pasa si crece la red? | ¿Cuántas pruebas requiere recorrer más destinos y servicios? | Cantidades de subredes, direcciones/PCs, servicios y un tiempo supuesto por prueba | Cantidad de pruebas y tiempo hipotético, no una medición |

## 1. Reducibilidad: comparar reconocedores

Se reduce equivalencia de AFD a vaciedad del lenguaje de un tercer AFD, C,
construido como producto con aceptación exclusiva (XOR):

    L(C) = L(A) △ L(B)
    L(A) = L(B) ⇔ L(C) = ∅

La implementación explora pares de estados alcanzables y registra los ya
visitados. No enumera todas las palabras, que son infinitas si el alfabeto no
está vacío. Si encuentra un par donde sólo un modelo acepta, reconstruye una
palabra de longitud mínima que demuestra la diferencia.

En la variante de aceptación prematura, B añade q8 a F. La palabra testigo
termina en DESTINO_ALCANZADO sin RETORNO_OK. No se presenta como una nueva falla
física: es una modificación deliberada del reconocedor para demostrar que el
procedimiento detecta un cambio de lenguaje. La variante renombrada demuestra
el caso equivalente. Ver [reducibilidad.md](reducibilidad.md).

## 2. Decidibilidad: una ejecución infinita no es un problema indecidible

Supuestos del ejercicio: un paquete, rutas fijas, destino fijo, siguiente salto
determinista, sin cambios de configuración ni pérdida aleatoria de paquetes.
En ese modelo, sin TTL, el nodo actual basta para identificar la configuración
relevante. Si se repite, se repetirá el mismo futuro.

- Con ruta correcta, el paquete llega a PC2.
- Con ruta circular y sin TTL, el encaminamiento idealizado puede continuar
  indefinidamente. **El problema de determinarlo sigue siendo decidible**:
  un observador registra configuraciones y detecta la repetición.
- Con TTL, cada reenvío realizado por un router reduce el valor. Si no puede
  reenviar sin agotarlo, descarta el paquete. Es una cota a la circulación, no
  una prueba de que había un ciclo: un camino correcto demasiado largo también
  puede agotar el TTL.
- La salida de PC1 no consume un reenvío de router. En este ejercicio TTL=2
  permite PC1 → R1 → R2, pero se descarta en R2 antes de reenviar. TTL=3 permite
  alcanzar PC2 por la ruta correcta.

El observador detiene el análisis al demostrar el ciclo; no entrega el paquete
ni repara la ruta. Desactivar el observador no hace que el problema cambie de
decidible a indecidible. Sin TTL se representa una hipótesis didáctica: IPv4 real
incluye TTL e IPv6 incluye Hop Limit.

Esto no demuestra ni refuta el problema de la parada para programas arbitrarios.
Tampoco permite afirmar que toda ejecución con una cantidad finita de nodos
termina: un grafo finito puede tener ciclos. Lo que permite decidir aquí es el
conjunto finito de configuraciones relevantes y las reglas estáticas conocidas.

Implementación: `src/utilidades/bucleRuteo.ts` y `src/componentes/BucleRuteo.tsx`.

## 3. Complejidad: mismo problema, dos algoritmos

Entrada: un grafo completo no dirigido con n vértices, incluidos A y B, y costos
no negativos en sus aristas (el generador visual utiliza costos positivos).
Problema: hallar un camino de costo mínimo de A a B,
sin obligación de visitar los demás vértices. **No es el viajante de comercio**.

Al ser no negativos los costos, existe un camino óptimo simple (sin repetir
vértices). Dijkstra y la enumeración exhaustiva de caminos simples deben hallar
el mismo costo, aunque en caso de empate puedan elegir caminos distintos.

### Cuentas utilizadas

Dijkstra usa matriz de adyacencia y procesa los n vértices, sin detenerse antes
en B. Cuenta n inspecciones al buscar el siguiente mínimo y n comprobaciones
de posibles relajaciones por iteración:

    D(n) = 2n² inspecciones
    tiempo asintótico de esta implementación: Θ(n²)

No se incluyen todas las instrucciones del lenguaje. Otras implementaciones,
por ejemplo con cola de prioridad, tienen otra cota.

Para fuerza bruta, k es la cantidad de vértices intermedios elegidos entre n−2:

    P(n−2,k) = (n−2)! / (n−2−k)!
    caminos = Σ[k=0..n−2] P(n−2,k)
    sumas de pesos = Σ[k=0..n−2] (k+1)·P(n−2,k)

El costo de cada candidato se suma desde cero. Con n=7 hay 326 caminos y 1.631
sumas de pesos, frente a las 98 inspecciones del Dijkstra implementado. Son
unidades abstractas distintas; no se deduce de su cociente una aceleración real
en segundos. El crecimiento es factorial: Θ((n−2)!) caminos y Θ((n−1)!) sumas.

### Animación y proyección

La interfaz precalcula trazas pequeñas y reproduce su avance con un presupuesto
de unidades por cuadro. El control de velocidad sólo cambia la reproducción.
No es una carrera medida de CPU ni representa latencia de red. El gráfico usa
hasta 9 vértices para mantener acotado el trabajo real.

La tabla para tamaños mayores calcula las fórmulas con enteros grandes; no
enumera físicamente todos esos caminos. Los tiempos suponen una tasa elegida
de operaciones por segundo. No son pronósticos del equipo del usuario.

El camino mínimo con pesos positivos tiene un algoritmo polinómico. Que fuerza
bruta sea costosa no convierte ese problema en NP-completo. El problema de
decisión «¿existe un camino de costo ≤ K?» está en P. El viajante exige un
recorrido que visite todos los vértices: su versión de decisión es NP-completa
y su versión de optimización es NP-difícil; aquí no se implementa.

Implementación: `src/utilidades/complejidadRutas.ts` y `src/componentes/ComplejidadRutas.tsx`.

## 4. Escala de pruebas: otra entrada, otra cuenta

Con una fuente, S subredes, H destinos por subred y P servicios, se realizan
S·H·P pruebas bajo el modelo de una prueba por destino y servicio. Con un costo
constante C por prueba, el trabajo es C·S·H·P. No se está calculando el camino
mínimo del grafo del ejercicio anterior.

Enumerar N direcciones es lineal en N; si N=2^h, es exponencial en los h bits
que describen el espacio. Una /64 contiene 2^64 direcciones candidatas, no
necesariamente esa cantidad de equipos. Los destinos conocidos se cuentan
por separado del espacio completo. En IPv4 se distinguen red, broadcast y
la dirección reservada para el router; una /24 con un gateway deja 253 PCs.

Las conclusiones «finito», «decidible» y «viable en tiempo humano» no son
sinónimos. El número de intentos puede ser finito pero impracticable bajo las
tasas supuestas. La proyección no prueba que existan todas esas PCs ni que
respondan, y no ejecuta las pruebas proyectadas.

## Referencias

- [RFC 1812, §5.3.1: TTL y reenvío](https://www.rfc-editor.org/rfc/rfc1812.html#section-5.3.1).
- [Dijkstra: algoritmo, prueba y complejidad](https://cp-algorithms.com/graph/dijkstra.html).
- [Ogihara, CSC527: vaciedad y equivalencia de AFD](https://www.cs.miami.edu/home/ogihara/csc527/new04-1.pdf#page=6).
