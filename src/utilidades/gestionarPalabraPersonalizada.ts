export interface EstadoPalabraPersonalizada {
  palabraEnEdicion: string[];
  palabraAnalizada: string[] | null;
  resultadoDesactualizado: boolean;
}

export type AccionPalabraPersonalizada =
  | { tipo: "AGREGAR_SIMBOLO"; simbolo: string }
  | { tipo: "QUITAR_ULTIMO" }
  | { tipo: "LIMPIAR" }
  | { tipo: "ANALIZAR" };

export const estadoInicialPalabraPersonalizada: EstadoPalabraPersonalizada = {
  palabraEnEdicion: [],
  palabraAnalizada: null,
  resultadoDesactualizado: false
};

export function gestionarPalabraPersonalizada(
  estado: EstadoPalabraPersonalizada,
  accion: AccionPalabraPersonalizada
): EstadoPalabraPersonalizada {
  if (accion.tipo === "ANALIZAR") {
    return {
      ...estado,
      palabraAnalizada: [...estado.palabraEnEdicion],
      resultadoDesactualizado: false
    };
  }

  let palabraEnEdicion = estado.palabraEnEdicion;

  if (accion.tipo === "AGREGAR_SIMBOLO" && accion.simbolo) {
    palabraEnEdicion = [...estado.palabraEnEdicion, accion.simbolo];
  } else if (accion.tipo === "QUITAR_ULTIMO" && estado.palabraEnEdicion.length > 0) {
    palabraEnEdicion = estado.palabraEnEdicion.slice(0, -1);
  } else if (accion.tipo === "LIMPIAR" && estado.palabraEnEdicion.length > 0) {
    palabraEnEdicion = [];
  }

  if (palabraEnEdicion === estado.palabraEnEdicion) {
    return estado;
  }

  return {
    palabraEnEdicion,
    palabraAnalizada: null,
    resultadoDesactualizado:
      estado.palabraAnalizada !== null || estado.resultadoDesactualizado
  };
}
