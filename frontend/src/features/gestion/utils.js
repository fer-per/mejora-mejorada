import { ETIQUETA_CAMBIO } from './constants.js';

export function formatearFechaHora(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
}

export function valorLegible(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}

export function diferencias(antes, despues) {
  if (!antes || !despues) return [];
  const claves = new Set([...Object.keys(antes), ...Object.keys(despues)]);
  return [...claves]
    .filter((clave) => JSON.stringify(antes[clave]) !== JSON.stringify(despues[clave]))
    .map((clave) => ({
      clave,
      etiqueta: ETIQUETA_CAMBIO[clave] ?? clave,
      antes: antes[clave],
      despues: despues[clave],
    }));
}

export function describirEntidad(tipo, item) {
  if (!item) return '';
  if (item.etiqueta) return item.etiqueta;
  switch (tipo) {
    case 'repositorios':
      return `Repositorio ${item.siglo ?? ''}-${item.numero ?? ''}`.trim();
    case 'fondos':
      return [item.denominacion, item.repositorio && `(${item.repositorio})`]
        .filter(Boolean)
        .join(' ');
    case 'escribanos':
      return [item.nombre_completo, item.fondo && `· ${item.fondo}`].filter(Boolean).join(' ');
    case 'protocolos':
      return [`Protocolo ${item.numero}`, item.fondo && `· ${item.fondo}`]
        .filter(Boolean)
        .join(' ');
    case 'anios':
      return [`Año ${item.anio}`, item.protocolo && `· Protocolo ${item.protocolo}`]
        .filter(Boolean)
        .join(' ');
    case 'registros':
      return [
        `Registro ${item.numero}`,
        item.anio != null && `· ${item.anio}`,
        item.protocolo && `· Protocolo ${item.protocolo}`,
      ]
        .filter(Boolean)
        .join(' ');
    case 'titulos':
      return item.nombre ?? `Título #${item.id}`;
    case 'interesados':
      return item.documento ? `${item.nombre} (${item.documento})` : item.nombre;
    default:
      return item.nombre ?? `#${item.id}`;
  }
}

const ETIQUETAS_CONTEO = {
  anios: ['año de protocolo', 'años de protocolo'],
  registros: ['registro', 'registros'],
  documentos: ['documento', 'documentos'],
  escribanos: ['escribano', 'escribanos'],
  protocolos: ['protocolo', 'protocolos'],
  titulos: ['título', 'títulos'],
  roles: ['vínculo con título', 'vínculos con títulos'],
};

export function resumenConteos(entidad) {
  if (!entidad) return [];
  return Object.entries(entidad)
    .filter(([clave, valor]) => (
      clave !== 'id'
      && clave !== 'etiqueta'
      && (typeof valor === 'number' || typeof valor === 'string')
    ))
    .map(([clave, valor]) => {
      const [singular, plural] = ETIQUETAS_CONTEO[clave] ?? [clave, clave];
      return {
        clave,
        etiqueta: Number(valor) === 1 ? singular : plural,
        valor,
      };
    });
}

export function calcularPaginas(pagina, totalPaginas) {
  const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4));
  const fin = Math.min(totalPaginas, inicio + 4);
  return Array.from({ length: Math.max(0, fin - inicio + 1) }, (_, indice) => inicio + indice);
}

export function paginasTotales(datos, porPaginaPredeterminado = 15) {
  return Math.max(1, Math.ceil(datos.total / (datos.porPagina || porPaginaPredeterminado)));
}
