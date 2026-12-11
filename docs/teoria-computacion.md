# Teoría de la Computación: preguntas, resultados y límites

Los módulos son experimentos distintos. Conviven con la simulación original de
PC1 → Switch1 → Router1 → Switch2 → PC2, sin alterar su topología, su API ni sus
AFD de red y protocolo. No envían tráfico de red real.

| Acceso | Pregunta | Qué se utiliza | Qué devuelve |
| --- | --- | --- | --- |
| Verificar modelo | ¿A y B aceptan las mismas palabras? | El AFD completo de red obtenido de una simulación y una variante en memoria | Equivalencia o una palabra testigo |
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

La aplicación práctica es una **verificación de regresiones del modelo**: después
de modificar un reconocedor, ¿conserva lo que aceptaba y rechazaba? No basta con
que coincida en uno o varios ejemplos. El producto permite responder para todas
las palabras de su alfabeto, incluidos los rechazos.

En la variante de retorno incorrecto, B conserva Q, Σ y F pero cambia una regla:

    A: δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qError
    B: δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qFinal

Es un defecto introducido deliberadamente **sólo en la copia B**, no una falla
del simulador actual. La búsqueda descubre un testigo completo de diez eventos:
llega al destino y luego informa el gateway de retorno incorrecto. El backend
puede producir esa palabra al configurar PC2 con gateway 10.0.0.254 en lugar de
Router1 eth1 = 10.0.0.1, manteniendo el resto del caso correcto. El comparador no
deduce esa configuración: compara definiciones de AFD. La variante renombrada
demuestra el caso equivalente. Ver [reducibilidad.md](reducibilidad.md).

La reducción transforma el **problema de equivalencia de dos AFD** en el
**problema de vaciedad de otro AFD**; no convierte PC1 en PC2 ni un autómata A
en un autómata B. En términos de la definición por mapeo, la transformación es
`f(⟨A,B⟩) = ⟨C⟩` y conserva la respuesta sí/no. El código no guarda toda la tabla
de C: calcula sus transiciones cuando las necesita y busca estados finales
alcanzables. Es la construcción y la consulta fusionadas, no una comparación
limitada a la última simulación. No se pretende demostrar indecidibilidad.

## 2. Complejidad: mismo problema, dos algoritmos

Entrada: un grafo completo no dirigido con n vértices, incluidos A y B, y costos
enteros no negativos en sus aristas (el generador visual utiliza costos positivos).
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

**Modelo de costo y tamaño de entrada.** Aquí n es la cantidad de vértices, no
la longitud en bits de la entrada de una máquina de Turing. La matriz tiene n²
entradas; se cuentan operaciones sobre palabras de máquina, con sumas y
comparaciones de costo constante. El código valida pesos enteros seguros y un
límite que mantiene exacta la suma de cualquier camino simple. Para pesos de
precisión arbitraria habría que incluir el costo de sus bits. Los contadores
no son movimientos de cabezal de una MT ni el costo total de React. La relación
con la materia es el análisis asintótico de algoritmos con un modelo de costo
declarado; no se afirma que todas las representaciones tengan idéntica cota.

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

Cada ronda de Dijkstra registra el vértice seleccionado con menor distancia
tentativa, su distancia definitiva y las distancias que mejoró. La vista de
rondas permite inspeccionar esas decisiones reales. «Mostrar resultado» salta
la reproducción; no cambia el cálculo ni sus contadores. La enumeración
explícita tiene un límite de nueve vértices también en sus utilidades, no sólo
en el control de la pantalla.

La tabla para tamaños mayores calcula las fórmulas con enteros grandes; no
enumera físicamente todos esos caminos. Los tiempos suponen una tasa elegida
de operaciones por segundo. No son pronósticos del equipo del usuario.

El camino mínimo con pesos positivos tiene un algoritmo polinómico. Que fuerza
bruta sea costosa no convierte ese problema en NP-completo. El problema de
decisión «¿existe un camino de costo ≤ K?» está en P. El viajante exige un
recorrido que visite todos los vértices: su versión de decisión es NP-completa
y su versión de optimización es NP-difícil; aquí no se implementa.

Implementación: `src/utilidades/complejidadRutas.ts` y `src/componentes/ComplejidadRutas.tsx`.

## 3. Escala de pruebas: otra entrada, otra cuenta

Con una fuente externa a las subredes de destino, S subredes, H destinos por
subred y P servicios, se realizan
S·H·P pruebas bajo el modelo de una prueba por destino y servicio. Con un costo
constante C por prueba, el trabajo es C·S·H·P. No se está calculando el camino
mínimo del grafo del ejercicio anterior. Una prueba de servicio no es un
paquete ni un salto. Si PC1 fuera parte de los destinos contados y se excluyera
la autoprueba, habría que descontarla; ése no es el escenario mostrado.

Enumerar N direcciones es lineal en N; si N=2^h, la cantidad de candidatos crece
exponencialmente en h, los bits libres de cada dirección. h no es por sí solo
la longitud total de la entrada codificada, y 2^h tampoco es el costo de
calcular este número con BigInt: es la cantidad de candidatos que habría que
recorrer si se ejecutaran las pruebas. Una /64 contiene 2^64 direcciones candidatas, no
necesariamente esa cantidad de equipos. Los destinos conocidos se cuentan
por separado del espacio completo. En IPv4 se distinguen red, broadcast y
la dirección reservada para el router; una /24 con un gateway deja 253 PCs.

Las conclusiones «finito», «decidible» y «viable en tiempo humano» no son
sinónimos. El número de intentos puede ser finito pero impracticable bajo las
tasas supuestas. La proyección no prueba que existan todas esas PCs ni que
respondan, y no ejecuta las pruebas proyectadas.

## 4. Qué mostrar y qué sostener en la defensa

1. **Punto de partida:** ejecutar el caso correcto y el de error de red. Los
   validadores producen eventos, y los AFD reconocen las palabras de eventos.
2. **Pregunta nueva:** no preguntar otra vez si esa palabra particular se acepta,
   sino si una modificación del AFD conserva su lenguaje completo. Comparar la
   copia renombrada (sí) y el retorno incorrecto (no), y seguir el testigo.
3. **Fundamento:** describir el producto, la aceptación exclusiva y la equivalencia
   con vaciedad. Cada par alcanzado representa la lectura de una misma palabra
   en ambos modelos. Ésta es la reducción; los botones sólo permiten observarla.
4. **Costo de un algoritmo:** en el ejercicio de rutas, mantener el mismo grafo
   para ambos algoritmos y comprobar el mismo costo mínimo. Explicar n rondas
   de dos barridos de n frente a elegir y ordenar todos los intermedios posibles.
   Aumentar n cambia la cantidad de trabajo, no transforma Dijkstra en factorial.
5. **Costo de una tarea masiva:** en la proyección, una fuente comprueba destinos
   y servicios. Duplicar destinos o servicios duplica las pruebas; enumerar una
   /64 es otra tarea que consultar una lista de equipos conocidos.

Los tres módulos comparten el contexto educativo de redes, pero no son una sola
medición ni tres fases de una misma simulación. Reducibilidad verifica lenguajes,
Dijkstra/fuerza bruta comparan estrategias de búsqueda y la proyección cuenta
pruebas hipotéticas. Estos módulos no demuestran que una red real sea correcta.
Tampoco debe atribuirse al backend la búsqueda de Dijkstra: esa búsqueda
pertenece al ejemplo aparte.

## Referencias

- [Cornell CS2110: caminos mínimos, Dijkstra e invariantes](https://www.cs.cornell.edu/courses/cs2110/2026fa/lectures/lec23/).
- [SJTU CS3313: vaciedad y equivalencia de AFD mediante diferencia simétrica](https://basics.sjtu.edu.cn/~longhuan/teaching/CS3313/chap4_Decidability.pdf).
- [Ogihara, CSC527: vaciedad y equivalencia de AFD](https://www.cs.miami.edu/home/ogihara/csc527/new04-1.pdf#page=6).
