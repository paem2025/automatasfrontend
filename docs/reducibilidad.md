# Verificar modelo: equivalencia mediante vaciedad

## Qué pregunta responde

Dados dos AFD completos A y B sobre el mismo alfabeto, ¿aceptan exactamente las mismas palabras?

El módulo utiliza la definición `revisedNetworkAutomata` que ya devuelve la simulación. No vuelve a consultar la API, no ejecuta pings ni calcula IP, máscara, gateway o rutas. Compara el lenguaje del modelo de referencia A con una variante B creada en memoria. No compara el AFD de red con el de protocolo: tienen responsabilidades distintas.

Las variantes son ejercicios de verificación del reconocedor, no configuraciones de dispositivos ni modificaciones del resultado de la simulación.

## Dos ejemplos para exponer

1. **Renombrar los estados.** Se cambian de manera consistente los nombres en Q, el inicial, F, el estado de rechazo y todas las transiciones. El lenguaje debe conservarse. La comparación completa comprueba la equivalencia.
2. **Aceptar antes de comprobar el retorno.** Se añade q8 a F y se conservan las transiciones. La palabra formada por los primeros nueve símbolos del caso correcto termina en q8. A la rechaza y B la acepta. Falta RETORNO_OK.

La segunda variante puede coincidir con A en las palabras completas de los tres casos precargados: la correcta y la del caso con puerto TCP cerrado terminan en qFinal para la red; la del gateway de destino incorrecto termina en qError. Visitar q8 durante una lectura no detiene un AFD. La aceptación se decide una vez consumida toda la palabra.

El testigo de nueve símbolos es una entrada formal truncada. No se afirma que sea una configuración que el backend genere actualmente, ni un fallo nuevo observado en la red. El dominio de la comparación es todo Σ*, incluidos registros incompletos o en orden incorrecto.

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

La transformación es computable y finita: se forman pares de estados y se consultan las funciones de transición. La implementación explora el producto sobre la marcha; no necesita materializar todos los pares no alcanzables. Encontrar una diferencia permite detener la búsqueda sin afirmar que se construyó el producto completo.

## Por qué el procedimiento responde correctamente

Después de cualquier prefijo u, el estado del producto es exactamente (δ*_A(q0_A,u), δ*_B(q0_B,u)). Esto se justifica por inducción: para ε el par es el inicial; al agregar un símbolo se aplica la transición de ambos modelos a ese mismo símbolo.

Si la búsqueda alcanza un par de F_C, reconstruye la palabra con la que llegó. Esa palabra pertenece a exactamente uno de los dos lenguajes y demuestra que no son equivalentes.

Si se agotan los pares alcanzables sin encontrar ninguno de F_C, ninguna palabra puede terminar en una diferencia. Los lenguajes son iguales. Los ciclos no impiden completar la exploración porque cada par visitado se registra y no se vuelve a encolar.

Una búsqueda en anchura encuentra un testigo de longitud mínima. Un arreglo vacío representa ε y debe distinguirse de la ausencia de testigo (`null`). Si los estados iniciales ya difieren en aceptación, ε es el contraejemplo.

El algoritmo presupone definiciones deterministas, completas y válidas, con el mismo alfabeto. Una definición incompleta o inválida produce un error de entrada; nunca se interpreta como equivalencia o no equivalencia. Tampoco se cambia silenciosamente un alfabeto para hacer comparables modelos de eventos distintos.

## Del algoritmo a la pantalla

- `src/utilidades/compararAutomatas.ts`: validación, índices de transición, búsqueda de pares y reconstrucción del testigo.
- `src/utilidades/variantesRed.ts`: creación de copias sin modificar la definición original.
- `src/componentes/VerificacionModelo.tsx`: selección, ejecución explícita y explicación de resultados. Cambiar la variante invalida la comparación anterior.
- `src/componentes/PaginaSimulador.tsx`: acceso disponible después de una simulación que contenga el AFD de red.

El resultado «C acepta» significa que se encontró una diferencia entre modelos, no que un paquete fue entregado. La equivalencia se refiere a los lenguajes de los AFD, no a que toda la aplicación o las reglas previas de red sean correctas. Si dos modelos comparten un mismo error, pueden ser equivalentes.

## Relación con los otros módulos

La verificación de equivalencia convive con tres ejercicios distintos, sin reemplazarlos ni modificar la simulación de red:

- **Decidibilidad: bucle de ruteo** estudia llegada, descarte y repetición de configuraciones en un modelo finito y estático. Un paquete que circula sin detenerse no convierte ese problema en indecidible.
- **Complejidad: Dijkstra vs fuerza bruta** compara dos algoritmos para encontrar un camino de costo mínimo en un grafo ponderado. No compara los AFD ni mide el tiempo de viaje de un paquete.
- **¿Qué pasa si crece la red?** proyecta el número de pruebas desde una PC hacia destinos y servicios, con tiempos hipotéticos por prueba. No ejecuta esas comunicaciones.

Para S subredes con H destinos por subred, N = S × H y el trabajo de una fuente es N intentos por servicio. O(SH) y O(N) describen lo mismo si el costo por intento es constante. Todas las PCs contra todas sería otro escenario, cuadrático en N. Enumerar un espacio de h bits requiere 2^h intentos: lineal en la cantidad de direcciones y exponencial en h. IPv6 /64 ofrece direcciones candidatas, no 2^64 PCs existentes.

Estos costos no se suman ni se presentan como una única «complejidad del sistema»: corresponden a entradas, preguntas y unidades diferentes. El alcance y los supuestos de cada ejercicio están en [teoria-computacion.md](teoria-computacion.md).

## Referencia

Mitsunori Ogihara, CSC527, capítulo 4, parte 1, páginas 6–7: [vaciedad y equivalencia de AFD](https://www.cs.miami.edu/home/ogihara/csc527/new04-1.pdf#page=6).
