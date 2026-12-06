import type { ResultadoAnalisisDecidibilidad } from "../utilidades/analizarDecidibilidad";

interface Propiedades {
  analisis: ResultadoAnalisisDecidibilidad;
  mostrarFormulas: () => void;
}

export function ResumenComplejidad({ analisis, mostrarFormulas }: Propiedades) {
  const { cantidadPasos, complejidad, decision, estadoAlcanzado } = analisis;
  const { secuencial, indexado, resultadosEquivalentes } = complejidad;

  return (
    <section className="complejidad-panel complejidad-resumen">
      <h3>¿Cuánto trabajo llevó leer la palabra?</h3>
      <p>
        {!analisis.entradaValida
          ? <>Entrada inválida: <strong>{decision}</strong>. Los contadores muestran el recorrido de diagnóstico.</>
          : !resultadosEquivalentes
            ? <>Las búsquedas no coincidieron. Revisá los detalles antes de comparar.</>
            : <>El autómata dio <strong>{cantidadPasos} {cantidadPasos === 1 ? "paso" : "pasos"}</strong>. Ambas búsquedas terminaron en <code>{estadoAlcanzado}</code>: <strong>{decision}</strong>.</>}
      </p>
      <div className="resumen-metodos">
        <article>
          <h4>Buscar en la lista</h4>
          <strong>{secuencial.comparaciones} {secuencial.comparaciones === 1 ? "comparación" : "comparaciones"}</strong>
          <p>Para encontrar cada regla, se mira fila por fila desde el principio.</p>
        </article>
        <article>
          <h4>Buscar con un índice</h4>
          <strong>{indexado.consultas} {indexado.consultas === 1 ? "consulta" : "consultas"}</strong>
          <p>Primero se arma el índice con {indexado.entradasConstruidas} reglas. Después se busca cada regla directamente.</p>
        </article>
      </div>
      <button type="button" className="detalle-analisis-boton" onClick={mostrarFormulas}>
        Ver fórmulas y detalles
      </button>
    </section>
  );
}
