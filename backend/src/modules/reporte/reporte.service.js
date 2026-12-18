import { registrarAccion } from '../auditoria/auditoria.repository.js';
import * as dashboardRepositorio from '../dashboard/dashboard.repository.js';
import { obtenerDashboard } from '../dashboard/dashboard.service.js';
import * as repositorio from './reporte.repository.js';
import { generarPdfReporte } from './reporte.pdf.js';

function esAdministrador(usuario) {
  return usuario?.perfil === 'ADMINISTRADOR';
}

function mapearDistribucion(filas) {
  return (filas ?? []).map((fila) => ({
    etiqueta: fila.etiqueta,
    total: Number(fila.total) || 0,
  }));
}

async function construirReporte(usuario) {
  const base = await obtenerDashboard(usuario);
  const admin = esAdministrador(usuario);

  const [porTipologia, porFondo, porSerie, tablas, listaUsuarios] = await Promise.all([
    dashboardRepositorio.obtenerDocumentosPorTipologia(1000),
    dashboardRepositorio.obtenerDocumentosPorFondo(1000),
    dashboardRepositorio.obtenerDocumentosPorSerie(1000),
    dashboardRepositorio.obtenerTablasDestacadas(200),
    admin ? repositorio.obtenerListaUsuariosReporte() : Promise.resolve([]),
  ]);

  const reporte = {
    ...base,
    generadoEn: base.generadoEn ?? new Date().toISOString(),
    usuarioSolicitante: {
      id: usuario.id,
      nombreCompleto:
        usuario.nombreCompleto ??
        `${usuario.nombres ?? ''} ${usuario.apellidos ?? ''}`.trim(),
      nombreUsuario: usuario.nombreUsuario,
      perfil: usuario.perfil,
    },
    distribuciones: {
      ...base.distribuciones,
      porTipologia: mapearDistribucion(porTipologia),
      porFondo: mapearDistribucion(porFondo),
      porSerie: mapearDistribucion(porSerie),
    },
    tablas: (tablas ?? []).map((fila) => ({
      nombre: fila.nombre,
      tamanoBytes: Number(fila.tamano_bytes) || 0,
      filas: Number(fila.filas) || 0,
      indices: Number(fila.indices) || 0,
    })),
  };

  if (admin && base.usuarios) {
    reporte.usuarios = {
      ...base.usuarios,
      lista: listaUsuarios,
    };
  }

  return reporte;
}

export async function obtenerReporte(usuario) {
  const reporte = await construirReporte(usuario);
  await registrarAccion({
    idUsuario: usuario.id,
    tipoAccion: 'CONSULTA_REPORTE',
    descripcion: 'Consulta del reporte de estado actual del sistema.',
  });
  return reporte;
}

export async function generarReportePdf(usuario) {
  const reporte = await construirReporte(usuario);
  const contenido = await generarPdfReporte(reporte);
  const marcaTiempo = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const nombreArchivo = `reporte-estado-sistema-${marcaTiempo}.pdf`;

  await registrarAccion({
    idUsuario: usuario.id,
    tipoAccion: 'DESCARGA_REPORTE',
    descripcion: `Descarga del reporte de estado actual del sistema en PDF (${nombreArchivo}).`,
  });

  return { nombreArchivo, contenido };
}
