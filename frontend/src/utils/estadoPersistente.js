export const PREFIJO_ESTADO_UI = 'siarc_ara_piloto_ui:';

const memoria = new Map();

export function crearClaveEstado(usuarioId, clave) {
  return `${PREFIJO_ESTADO_UI}${usuarioId ?? 'anon'}:${clave}`;
}

export function leerEstadoPersistente(clave, valorInicial, persistir = true) {
  if (memoria.has(clave)) return memoria.get(clave);

  if (persistir) {
    try {
      const guardado = sessionStorage.getItem(clave);
      if (guardado !== null) {
        const valor = JSON.parse(guardado);
        memoria.set(clave, valor);
        return valor;
      }
    } catch {
      // Si el almacenamiento no está disponible, se usa el valor inicial.
    }
  }

  const inicial = typeof valorInicial === 'function' ? valorInicial() : valorInicial;
  memoria.set(clave, inicial);
  return inicial;
}

export function escribirEstadoPersistente(clave, valor, persistir = true) {
  memoria.set(clave, valor);
  if (!persistir) return;

  try {
    sessionStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // El estado sigue disponible en memoria durante la sesión de la pestaña.
  }
}

export function limpiarEstadoPersistente() {
  memoria.clear();
  try {
    for (let indice = sessionStorage.length - 1; indice >= 0; indice -= 1) {
      const clave = sessionStorage.key(indice);
      if (clave?.startsWith(PREFIJO_ESTADO_UI)) {
        sessionStorage.removeItem(clave);
      }
    }
  } catch {
    // Sin sessionStorage no hay nada que limpiar.
  }
}
