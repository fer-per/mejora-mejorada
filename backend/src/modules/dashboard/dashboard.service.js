import { PERFILES } from '../../middlewares/authorize.js';
import * as repositorio from './dashboard.repository.js';

function numero(valor) {
  if (valor === null || valor === undefined) return 0;
  const convertido = Number(valor);
  return Number.isFinite(convertido) ? convertido : 0;
}

function iso(valor) {
  if (!valor) return null;
  return valor instanceof Date ? valor.toISOString() : valor;
}

function periodoMeses(cantidad = 12) {
  const periodos = [];
  const hoy = new Date();
  for (let indice = cantidad - 1; indice >= 0; indice -= 1) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - indice, 1);
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    periodos.push(`${anio}-${mes}`);
  }
  return periodos;
}

function completarMeses(filas) {
  const mapa = new Map(filas.map((fila) => [fila.periodo, numero(fila.total)]));
  return periodoMeses().map((periodo) => ({
    periodo,
    total: mapa.get(periodo) ?? 0,
  }));
}

function aDtoActividad(fila) {
  return {
    id: fila.id,
    tipoAccion: fila.tipo_accion,
    descripcion: fila.descripcion,
    fechaHora: iso(fila.fecha_hora),
    usuario: fila.nombre_usuario
      ? {
          nombreUsuario: fila.nombre_usuario,
          nombreCompleto: `${fila.nombres ?? ''} ${fila.apellidos ?? ''}`.trim(),
        }
      : null,
  };
}

export async function obtenerDashboard(usuario) {
  const esAdmin = usuario?.perfil === PERFILES.ADMINISTRADOR;

  const [
    sistema,
    acervo,
    anios,
    tipologias,
    conservacion,
    fondos,
    series,
    meses,
    tablas,
  ] = await Promise.all([
    repositorio.obtenerSistema(),
    repositorio.obtenerAcervo(),
    repositorio.obtenerDocumentosPorAnio(),
    repositorio.obtenerDocumentosPorTipologia(),
    repositorio.obtenerDocumentosPorConservacion(),
    repositorio.obtenerDocumentosPorFondo(),
    repositorio.obtenerDocumentosPorSerie(),
    repositorio.obtenerIngresosPorMes(),
    repositorio.obtenerTablasDestacadas(),
  ]);

  const detalle = {
    generadoEn: new Date().toISOString(),
    sistema: {
      base: sistema.base,
      esquema: sistema.esquema,
      version: sistema.version,
      tamanoBytes: numero(sistema.tamano_bytes),
      inicio: iso(sistema.inicio),
      uptimeSegundos: numero(sistema.uptime_segundos),
      conexiones: numero(sistema.conexiones),
      consultasActivas: numero(sistema.consultas_activas),
      maxConexiones: numero(sistema.max_conexiones),
      tablas: numero(sistema.tablas),
      indices: numero(sistema.indices),
      cacheHit: numero(sistema.cache_hit),
      commits: numero(sistema.commits),
      rollbacks: numero(sistema.rollbacks),
      tuplasLeidas: numero(sistema.tuplas_leidas),
      tuplasObtenidas: numero(sistema.tuplas_obtenidas),
    },
    acervo: {
      documentos: numero(acervo.documentos),
      anulados: numero(acervo.anulados),
      titulos: numero(acervo.titulos),
      interesados: numero(acervo.interesados),
      roles: numero(acervo.roles),
      registros: numero(acervo.registros),
      anios: numero(acervo.anios),
      protocolos: numero(acervo.protocolos),
      escribanos: numero(acervo.escribanos),
      fondos: numero(acervo.fondos),
      repositorios: numero(acervo.repositorios),
      cambios: numero(acervo.cambios),
      digitalizados: numero(acervo.digitalizados),
      sinArchivo: numero(acervo.sin_archivo),
      tamanoBytes: numero(acervo.tamano_bytes),
      desde: acervo.desde ?? null,
      hasta: acervo.hasta ?? null,
    },
    distribuciones: {
      porAnio: anios,
      porTipologia: tipologias.map((fila) => ({ etiqueta: fila.etiqueta, total: numero(fila.total) })),
      porConservacion: conservacion.map((fila) => ({
        etiqueta: fila.etiqueta,
        total: numero(fila.total),
      })),
      porFondo: fondos.map((fila) => ({ etiqueta: fila.etiqueta, total: numero(fila.total) })),
      porSerie: series.map((fila) => ({ etiqueta: fila.etiqueta, total: numero(fila.total) })),
      ingresosPorMes: completarMeses(meses),
    },
    tablas: tablas.map((fila) => ({
      nombre: fila.nombre,
      tamanoBytes: numero(fila.tamano_bytes),
      filas: numero(fila.filas),
      indices: numero(fila.indices),
    })),
  };

  if (usuario?.perfil === PERFILES.USUARIO_EXTERNO) {
    return {
      generadoEn: detalle.generadoEn,
      acervo: detalle.acervo,
      distribuciones: detalle.distribuciones,
    };
  }

  if (!esAdmin) {
    return detalle;
  }

  const [usuarios, actividad, reciente] = await Promise.all([
    repositorio.obtenerUsuarios(),
    repositorio.obtenerActividadHoy(),
    repositorio.obtenerActividadReciente(),
  ]);

  return {
    ...detalle,
    usuarios: {
      total: numero(usuarios.total),
      activos: numero(usuarios.activos),
      inactivos: numero(usuarios.inactivos),
      bloqueados: numero(usuarios.bloqueados),
      sesionesActivas: numero(usuarios.sesionesActivas),
      porPerfil: usuarios.porPerfil.map((fila) => ({
        etiqueta: fila.etiqueta,
        total: numero(fila.total),
      })),
    },
    actividad: {
      hoy: numero(actividad.hoy),
      semana: numero(actividad.semana),
      sesionesHoy: numero(actividad.sesiones_hoy),
      fallosHoy: numero(actividad.fallos_hoy),
      reciente: reciente.map(aDtoActividad),
    },
  };
}
