# Verificar modelo: equivalencia mediante vaciedad

## Qué pregunta responde

Dados dos AFD completos A y B sobre el mismo alfabeto, ¿aceptan exactamente las mismas palabras?

El módulo utiliza la definición `revisedNetworkAutomata` que ya devuelve la simulación. No vuelve a consultar la API, no ejecuta pings ni calcula IP, máscara, gateway o rutas. Compara el lenguaje del modelo de referencia A con una variante B creada en memoria. No compara el AFD de red con el de protocolo: tienen responsabilidades distintas.

Las variantes son ejercicios de verificación del reconocedor, no configuraciones de dispositivos ni modificaciones del resultado de la simulación.

## Dos ejemplos para exponer

1. **Renombrar los estados.** Se cambian de manera consistente los nombres en Q, el inicial, F, el estado de rechazo y todas las transiciones. El lenguaje debe conservarse. La comparación completa comprueba la equivalencia.
2. **Aceptar un gateway de retorno incorrecto.** Se introduce una regresión deliberada en B: una única transición que iba a qError pasa a qFinal. Q, Σ, el inicial y F se conservan. No se atribuye este defecto al modelo actual A.

    A: δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qError
    B: δ(q8, GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER) = qFinal
    F_A = F_B = {qFinal}

La segunda variante todavía acepta el caso correcto y la palabra de red del caso con puerto TCP cerrado. Pero acepta indebidamente la palabra completa del caso precargado «Caso con error», que el modelo A rechaza. Es útil como prueba de regresión: una modificación aparentemente local cambia el lenguaje reconocido, aunque algunos ejemplos conocidos sigan funcionando. La aceptación se decide una vez consumida toda la palabra, no al visitar un estado intermedio.

### Relación comprobable con la simulación

El escenario `escenarioDemostracionErrorRed` de `src/datos/configuracionPredeterminada.ts` tiene PC1 `192.168.1.10`, gateway `192.168.1.1`; PC2 `10.0.0.20`, gateway incorrecto `10.0.0.254`; Router1 eth0 `192.168.1.1` y eth1 `10.0.0.1`, todos con máscara `255.255.255.0`. Al simular TCP/443 disponible, el backend produce:

    IP_ORIGEN_OK · IP_DESTINO_OK · MASCARA_OK · DISTINTA_RED · GATEWAY_OK ·
    ARP_SOLICITUD · ARP_RESPUESTA · RUTA_OK · DESTINO_ALCANZADO ·
    GATEWAY_DESTINO_NO_CORRESPONDE_ROUTER

La búsqueda sobre las definiciones reales descubre esa misma palabra de diez símbolos como testigo mínimo: A termina en qError y B en qFinal. No se entrega esta palabra al algoritmo ni se codifica la respuesta. La configuración es un ejemplo reproducible elegido aparte: el verificador no infiere IP, máscara o gateway a partir del testigo, ni presupone que éste sea la traza de la última simulación. El modelo de referencia es el mismo para las distintas configuraciones.

El dominio formal de la comparación sigue siendo todo Σ*, incluidos registros incompletos o en orden incorrecto; no se restringe a los tres escenarios precargados. Que aquí el testigo tenga un escenario concreto no convierte la equivalencia de AFD en una verificación de todas las reglas previas de red.

## La reducción

Problema de origen: EQ_AFD = {⟨A,B⟩ : L(A) = L(B)}.

Problema de destino: VACIO_AFD = {⟨C⟩ : L(C) = ∅}.

La transformación construye el producto C:

- Q_C = Q_A × Q_B.
- Alfabeto: el alfabeto común Σ.
- Estado inicial: (q0_A, q0_B).
- δ_C((a,b), s) = (δ_A(a,s), δ_B(b,s)).
- F_C contiene los pares en los que exactamente uno de los dos estados pertenece al conjunto de aceptación de su modelo.

Así, C acepta precisamente las palabras que los modelos clasifican de manera diferente:

    L(C) = (L(A) ∖ L(B)) ∪ (L(B) ∖ L(A))
    L(A) = L(B) ⇔ L(C) = ∅

La reducción formal es la función computable f(⟨A,B⟩) = ⟨C⟩: a partir de las definiciones finitas de A y B se puede producir la definición finita del producto C. No se usa la respuesta al problema original para construirlo.

La implementación práctica combina dos operaciones: construye implícitamente las transiciones del producto al necesitarlas y comprueba la vaciedad buscando aceptación alcanzable. No exporta un AFD C completo como resultado separado. Encontrar una diferencia permite detener la búsqueda; por eso ni todos los pares posibles ni todos los alcanzables tienen que haberse explorado cuando hay un testigo. Esto implementa el método basado en la reducción, sin afirmar que se materializó todo C.

## Por qué el procedimiento responde correctamente

Después de cualquier prefijo u, el estado del producto es exactamente (δ*_A(q0_A,u), δ*_B(q0_B,u)). Esto se justifica por inducción: para ε el par es el inicial; al agregar un símbolo se aplica la transición de ambos modelos a ese mismo símbolo.

Si la búsqueda alcanza un par de F_C, reconstruye la palabra con la que llegó. Esa palabra pertenece a exactamente uno de los dos lenguajes y demuestra que no son equivalentes.

Si se agotan los pares alcanzables sin encontrar ninguno de F_C, ninguna palabra puede terminar en una diferencia. Los lenguajes son iguales. Los ciclos no impiden completar la exploración porque cada par visitado se registra y no se vuelve a encolar.

Una búsqueda en anchura encuentra un testigo de longitud mínima. Un arreglo vacío representa ε y debe distinguirse de la ausencia de testigo (`null`). Si los estados iniciales ya difieren en aceptación, ε es el contraejemplo.

El algoritmo presupone definiciones deterministas, completas y válidas, con el mismo alfabeto. Una definición incompleta o inválida produce un error de entrada; nunca se interpreta como equivalencia o no equivalencia. Tampoco se cambia silenciosamente un alfabeto para hacer comparables modelos de eventos distintos.

Con n_A y n_B estados y k símbolos, hay como máximo n_A × n_B pares. Tras indexar y validar las definiciones, la búsqueda cuesta O(k × n_A × n_B) en el peor caso y almacena O(n_A × n_B) nodos. El modelo de red actual tiene 12 estados y 25 símbolos: el producto tiene como máximo 144 pares, aunque estos ejemplos alcanzan muchos menos.

## Del algoritmo a la pantalla

- `src/utilidades/compararAutomatas.ts`: validación, índices de transición, búsqueda de pares y reconstrucción del testigo.
- `src/utilidades/variantesRed.ts`: creación de copias sin modificar la definición original. La variante de retorno exige que exista la transición de rechazo esperada, qError no sea aceptante y qFinal sí lo sea; si no se cumplen esos supuestos, informa un error en lugar de fingir el ejemplo.
- `src/componentes/VerificacionModelo.tsx`: selección, ejecución explícita y explicación de resultados. Cambiar la variante invalida la comparación anterior.
- `src/componentes/PaginaSimulador.tsx`: acceso disponible después de una simulación que contenga el AFD de red.

El resultado «C acepta» significa que se encontró una diferencia entre modelos, no que un paquete fue entregado. La equivalencia se refiere a los lenguajes de los AFD, no a que toda la aplicación o las reglas previas de red sean correctas. Si dos modelos comparten un mismo error, pueden ser equivalentes.

Las pruebas de variantes comprueban que sólo cambia una transición y que se conservan F, el éxito normal, los prefijos incompletos y los otros errores de retorno. Las pruebas del motor cubren ε, ciclos, estados inalcanzables, alfabetos, entradas inválidas y contrastan pares pequeños con enumeración exhaustiva acotada. Las pruebas de interfaz ejecutan el motor real y verifican el recorrido, la invalidación de resultados y el cierre de diálogos. Los fixtures unitarios no reemplazan el contraste con una respuesta del backend real.

## Relación con los otros módulos

La verificación de equivalencia convive con dos ejercicios distintos, sin reemplazarlos ni modificar la simulación de red:

- **Complejidad: Dijkstra vs fuerza bruta** compara dos algoritmos para encontrar un camino de costo mínimo en un grafo ponderado. No compara los AFD ni mide el tiempo de viaje de un paquete.
- **¿Qué pasa si crece la red?** proyecta el número de pruebas desde una PC hacia destinos y servicios, con tiempos hipotéticos por prueba. No ejecuta esas comunicaciones.

Para S subredes con H destinos por subred, N = S × H y el trabajo de una fuente es N intentos por servicio. O(SH) y O(N) describen lo mismo si el costo por intento es constante. Todas las PCs contra todas sería otro escenario, cuadrático en N. Enumerar un espacio de h bits requiere 2^h intentos: lineal en la cantidad de direcciones y exponencial en h. IPv6 /64 ofrece direcciones candidatas, no 2^64 PCs existentes.

Estos costos no se suman ni se presentan como una única «complejidad del sistema»: corresponden a entradas, preguntas y unidades diferentes. El alcance y los supuestos de cada ejercicio están en [teoria-computacion.md](teoria-computacion.md).

## Referencia

Mitsunori Ogihara, CSC527, capítulo 4, parte 1, páginas 6–7: [vaciedad y equivalencia de AFD](https://www.cs.miami.edu/home/ogihara/csc527/new04-1.pdf#page=6).
