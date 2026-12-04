import { peticion } from '../../services/api.js';

export function obtenerDashboard() {
  return peticion('/api/dashboard');
}
