import { revocarSesion } from './sesiones.repository.js';

const RETRASO_CIERRE_MS = 4000;
const pendientes = new Map();

export function programarCierreSesion(idSesion, retrasoMs = RETRASO_CIERRE_MS) {
  if (!idSesion) return;
  cancelarCierreSesion(idSesion);

  const temporizador = setTimeout(() => {
    pendientes.delete(idSesion);
    revocarSesion(idSesion).catch((error) => {
      console.error('[siarc-ara] No se pudo cerrar la sesión al cerrar la ventana:', error.message);
    });
  }, retrasoMs);

  if (typeof temporizador.unref === 'function') {
    temporizador.unref();
  }
  pendientes.set(idSesion, temporizador);
}

export function cancelarCierreSesion(idSesion) {
  const temporizador = pendientes.get(idSesion);
  if (!temporizador) return false;
  clearTimeout(temporizador);
  pendientes.delete(idSesion);
  return true;
}

export function consumarCierreSesion(idSesion) {
  return cancelarCierreSesion(idSesion);
}
