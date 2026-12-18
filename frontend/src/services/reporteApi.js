import { apiArchivo, peticion } from './api.js';

export function obtenerReporte() {
  return peticion('/api/reporte');
}

export async function descargarReportePdf() {
  const blob = await apiArchivo('/api/reporte/pdf');
  const url = URL.createObjectURL(blob);
  const marcaTiempo = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `reporte-estado-sistema-${marcaTiempo}.pdf`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
