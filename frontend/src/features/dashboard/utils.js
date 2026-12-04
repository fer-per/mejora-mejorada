export function formatearNumero(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';
  return numero.toLocaleString('es-PE');
}

export function formatearBytes(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return '0 B';
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB'];
  const indice = Math.min(Math.floor(Math.log(numero) / Math.log(1024)), unidades.length - 1);
  const convertido = numero / 1024 ** indice;
  const decimales = convertido >= 100 || indice === 0 ? 0 : 1;
  return `${convertido.toLocaleString('es-PE', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })} ${unidades[indice]}`;
}

export function formatearUptime(segundos) {
  const total = Number(segundos);
  if (!Number.isFinite(total) || total < 0) return '—';
  const dias = Math.floor(total / 86400);
  const horas = Math.floor((total % 86400) / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  if (dias > 0) return `${dias} d ${horas} h`;
  if (horas > 0) return `${horas} h ${minutos} min`;
  return `${minutos} min`;
}

export function formatearHora(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatearFechaHora(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatearFechaHoy() {
  const texto = new Date().toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function porcentaje(total, parte) {
  const denominador = Number(total);
  const numerador = Number(parte);
  if (!Number.isFinite(denominador) || denominador <= 0) return 0;
  return Math.round((numerador / denominador) * 1000) / 10;
}

export function etiquetaMes(periodo) {
  const [anio, mes] = String(periodo ?? '').split('-');
  const fecha = new Date(Number(anio), Number(mes) - 1, 1);
  if (Number.isNaN(fecha.getTime())) return periodo;
  return fecha.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '');
}

export function colorConservacion(estado) {
  const normalizado = String(estado ?? '').toLowerCase();
  if (normalizado.startsWith('buen')) return '#3f7d55';
  if (normalizado.startsWith('mal')) return '#a33a33';
  return '#c98a1f';
}

export const PALETA = [
  '#6d1a1d',
  '#a33a33',
  '#c26a45',
  '#e6b24a',
  '#8d7a45',
  '#5f7d6b',
  '#3e6b85',
  '#6b5a7a',
];

export function colorSerie(indice) {
  return PALETA[indice % PALETA.length];
}
