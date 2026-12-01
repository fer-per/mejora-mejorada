import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BarraNavegacion from '../components/BarraNavegacion.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { listarAuditoria, listarUsuarios } from '../services/api.js';
import { obtenerResumenGestion } from '../services/gestionApi.js';

const ETIQUETA_PERFIL = {
  admin: 'Administrador',
  archivero: 'Archivista',
  viewer: 'Usuario externo',
};

const METRICAS_DOCUMENTALES = [
  { clave: 'documentos', etiqueta: 'Documentos activos' },
  { clave: 'anulados', etiqueta: 'Documentos anulados' },
  { clave: 'fondos', etiqueta: 'Fondos' },
  { clave: 'protocolos', etiqueta: 'Protocolos' },
  { clave: 'registros', etiqueta: 'Registros' },
  { clave: 'titulos', etiqueta: 'Títulos' },
  { clave: 'escribanos', etiqueta: 'Escribanos' },
  { clave: 'interesados', etiqueta: 'Interesados' },
];

const NOMBRES_FEMENINOS = new Set([
  'ana', 'maria', 'marta', 'carmen', 'lucia', 'laura', 'rosa', 'elena', 'sofia',
  'paula', 'andrea', 'diana', 'patricia', 'claudia', 'veronica', 'silvia',
  'gabriela', 'isabel', 'julia', 'lorena', 'monica', 'nancy', 'yolanda',
  'gloria', 'teresa', 'cristina', 'beatriz', 'mercedes', 'pilar', 'raquel',
  'sandra', 'sonia', 'susana', 'ximena', 'zulema', 'karina', 'milagros',
  'nadia', 'noelia', 'olga', 'rebeca', 'rocio', 'sara', 'valeria', 'vanesa',
  'violeta', 'yesenia', 'luz', 'soledad', 'consuelo', 'rosario', 'piedad',
  'amparo', 'dolores', 'angeles', 'nieves', 'fatima', 'ines', 'irma', 'elsa',
  'alicia', 'catalina', 'cecilia', 'estela', 'eva', 'flor', 'griselda',
  'janet', 'jessica', 'juana', 'lidia', 'lourdes', 'magaly', 'margarita',
  'maribel', 'marisol', 'miriam', 'nora', 'ruth', 'silvana', 'tatiana',
  'zoila', 'carla', 'carolina', 'daniela', 'fernanda', 'francisca', 'jimena',
  'leslie', 'liz', 'marcia', 'melissa', 'nayeli', 'pamela', 'priscila',
  'reyna', 'romina', 'rosmery', 'roxana', 'sabrina', 'solange', 'tania',
  'virginia', 'viviana', 'wendy', 'yessica', 'yuliana',
]);

const ETIQUETAS_ACCION = {
  INICIO_SESION_EXITOSO: 'Sesión',
  INICIO_SESION_FALLIDO: 'Sesión',
  INICIO_SESION_BLOQUEADO: 'Sesión',
  INICIO_SESION_RECHAZADO: 'Sesión',
  CIERRE_SESION: 'Sesión',
  CONSULTA_DETALLE_DOCUMENTO: 'Consulta',
  CONSULTA_DOCUMENTAL: 'Consulta',
  CONSULTA_DUPLICADOS: 'Consulta',
  CONSULTA_ESTRUCTURA: 'Consulta',
  CONSULTA_GESTION: 'Consulta',
  VISUALIZACION_DOCUMENTO: 'Consulta',
  EDICION_DOCUMENTO: 'Edición',
  EDICION_ESTRUCTURA: 'Edición',
  EDICION_MASIVA: 'Edición',
  ANULACION_DOCUMENTO: 'Anulación',
  RESTAURACION_DOCUMENTO: 'Restauración',
  REVERSION_DOCUMENTO: 'Reversión',
  REVERSION_OPERACION: 'Reversión',
  REEMPLAZO_ARCHIVO: 'Reemplazo',
  FUSION_ESTRUCTURA: 'Fusión',
  PREVISUALIZACION_FUSION: 'Fusión',
  CARGA_MASIVA_METADATOS: 'Carga',
  CARGA_ARCHIVO_ACERVO: 'Carga',
  VINCULACION_ARCHIVO_ACERVO: 'Vinculación',
  CREACION_USUARIO: 'Usuario',
  ACTUALIZACION_USUARIO: 'Usuario',
};

const MENSAJE_ERROR = 'No se pudo cargar esta información.';

function normalizarNombre(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function saludoPara(nombre) {
  const primerNombre = normalizarNombre(nombre).split(/\s+/)[0];
  return NOMBRES_FEMENINOS.has(primerNombre) ? 'Bienvenida' : 'Bienvenido';
}

function etiquetaAccion(tipo) {
  if (!tipo) return 'Acción';
  if (ETIQUETAS_ACCION[tipo]) return ETIQUETAS_ACCION[tipo];
  const texto = tipo.replace(/_/g, ' ').toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatearHora(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatearFechaHoy() {
  const texto = new Date().toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function agruparActividad(resultados = []) {
  const grupos = [];
  for (const accion of resultados) {
    const usuario = accion.usuario?.nombreUsuario ?? 'Sistema';
    const clave = `${usuario}|${accion.tipoAccion ?? ''}|${accion.descripcion}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.clave === clave) {
      ultimo.repeticiones += 1;
    } else {
      grupos.push({ clave, repeticiones: 1, accion });
    }
  }
  return grupos;
}

function SeccionError({ mensaje }) {
  return (
    <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
      {mensaje}
    </div>
  );
}

export default function InicioPage() {
  const { usuario } = useAuth();
  const rol = usuario?.role;
  const esAdmin = rol === 'admin';
  const puedeGestionar = esAdmin || rol === 'archivero';
  const perfil = ETIQUETA_PERFIL[rol] ?? usuario?.perfil ?? '';

  const [carga, setCarga] = useState({ cargando: true, datos: {}, errores: {} });

  useEffect(() => {
    let activo = true;
    const tareas = {};

    if (puedeGestionar) {
      tareas.resumen = obtenerResumenGestion();
    }
    if (esAdmin) {
      tareas.usuariosActivos = listarUsuarios({ estado: 'ACTIVO', porPagina: 1 });
      tareas.usuariosInactivos = listarUsuarios({ estado: 'INACTIVO', porPagina: 1 });
      tareas.actividad = listarAuditoria({ porPagina: 5 });
    }

    const claves = Object.keys(tareas);
    setCarga({ cargando: true, datos: {}, errores: {} });

    Promise.allSettled(Object.values(tareas)).then((resultados) => {
      if (!activo) return;
      const datos = {};
      const errores = {};
      resultados.forEach((resultado, indice) => {
        const clave = claves[indice];
        if (resultado.status === 'fulfilled') {
          datos[clave] = resultado.value;
        } else {
          errores[clave] = resultado.reason?.message || MENSAJE_ERROR;
        }
      });
      setCarga({ cargando: false, datos, errores });
    });

    return () => {
      activo = false;
    };
  }, [esAdmin, puedeGestionar]);

  const { cargando, datos, errores } = carga;
  const nombre = usuario?.name || usuario?.nombreUsuario || '';
  const saludo = nombre ? `${saludoPara(nombre)}, ${nombre}` : 'Sesión activa';
  const gruposActividad = datos.actividad ? agruparActividad(datos.actividad.resultados) : [];
  const metricasDestacadas = METRICAS_DOCUMENTALES.filter(
    (metrica) => metrica.clave === 'documentos' || metrica.clave === 'titulos',
  );
  const metricasSecundarias = METRICAS_DOCUMENTALES.filter(
    (metrica) => metrica.clave !== 'documentos' && metrica.clave !== 'titulos',
  );

  return (
    <div className="app-fondo dashboard-fondo">
      <BarraNavegacion />

      <main className="dashboard-panel">
        <div className="dashboard-contexto">
          <h1 className="dashboard-contexto-panel">Panel de trabajo</h1>
          <span className="dashboard-contexto-sep">·</span>
          <span>{saludo}</span>
          <span className="dashboard-contexto-sep">·</span>
          <span>{perfil}</span>
          <span className="dashboard-contexto-sep">·</span>
          <span>{formatearFechaHoy()}</span>
        </div>

        {puedeGestionar && (
          <section className="dashboard-seccion">
            <div className="dashboard-seccion-cabecera">
              <h2 className="dashboard-seccion-titulo">Acervo documental</h2>
              <Link to="/gestion" className="dashboard-enlace">Administrar acervo</Link>
            </div>
            {cargando && <p className="dashboard-estado" role="status">Cargando resumen...</p>}
            {errores.resumen && <SeccionError mensaje={errores.resumen} />}
            {datos.resumen && (
              <>
                <div className="dashboard-destacados">
                  {metricasDestacadas.map((metrica) => {
                    const valor = datos.resumen[metrica.clave];
                    const bajo = valor == null || Number(valor) <= 1;
                    return (
                      <div
                        className={`dashboard-destacado${bajo ? ' bajo' : ''}`}
                        key={metrica.clave}
                      >
                        <span className="dashboard-destacado-valor">{valor ?? '—'}</span>
                        <span className="dashboard-destacado-etiqueta">{metrica.etiqueta}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="dashboard-indicadores">
                  {metricasSecundarias.map((metrica) => {
                    const valor = datos.resumen[metrica.clave];
                    const bajo = valor == null || Number(valor) <= 1;
                    return (
                      <div
                        className={`dashboard-indicador${bajo ? ' bajo' : ''}`}
                        key={metrica.clave}
                      >
                        <span className="dashboard-indicador-valor">{valor ?? '—'}</span>
                        <span className="dashboard-indicador-etiqueta">{metrica.etiqueta}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {esAdmin && (
          <div className="dashboard-columnas">
            <section className="dashboard-seccion">
              <div className="dashboard-seccion-cabecera">
                <h2 className="dashboard-seccion-titulo">Usuarios</h2>
                <Link to="/usuarios" className="dashboard-enlace">Gestionar</Link>
              </div>
              {cargando && <p className="dashboard-estado" role="status">Cargando usuarios...</p>}
              {errores.usuariosActivos && <SeccionError mensaje={errores.usuariosActivos} />}
              {errores.usuariosInactivos && <SeccionError mensaje={errores.usuariosInactivos} />}
              {(datos.usuariosActivos || datos.usuariosInactivos) && (
                <table className="dashboard-tabla-conteos">
                  <tbody>
                    <tr>
                      <td>Activos</td>
                      <td
                        className={`dashboard-conteo-valor${
                          Number(datos.usuariosActivos?.total) > 1 ? ' destacado' : ' tenue'
                        }`}
                      >
                        {datos.usuariosActivos?.total ?? '—'}
                      </td>
                    </tr>
                    <tr>
                      <td>Inactivos</td>
                      <td className="dashboard-conteo-valor tenue">
                        {datos.usuariosInactivos?.total ?? '—'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </section>

            <section className="dashboard-seccion dashboard-columna-actividad">
              <div className="dashboard-seccion-cabecera">
                <h2 className="dashboard-seccion-titulo">Actividad reciente</h2>
                <Link to="/auditoria" className="dashboard-enlace">Ver auditoría completa</Link>
              </div>
              {cargando && <p className="dashboard-estado" role="status">Cargando actividad...</p>}
              {errores.actividad && <SeccionError mensaje={errores.actividad} />}
              {datos.actividad && gruposActividad.length === 0 && (
                <p className="dashboard-estado">Sin acciones registradas.</p>
              )}
              {gruposActividad.length > 0 && (
                <ul className="dashboard-actividad">
                  {gruposActividad.map((grupo) => (
                    <li key={grupo.accion.id} className="dashboard-actividad-item">
                      <span className="dashboard-actividad-hora">{formatearHora(grupo.accion.fechaHora)}</span>
                      <span className="dashboard-actividad-usuario">
                        {grupo.accion.usuario?.nombreUsuario ?? 'Sistema'}
                      </span>
                      <span
                        className="dashboard-actividad-tipo"
                        title={grupo.accion.tipoAccion ?? ''}
                      >
                        {etiquetaAccion(grupo.accion.tipoAccion)}
                      </span>
                      <span className="dashboard-actividad-accion" title={grupo.accion.descripcion}>
                        {grupo.accion.descripcion}
                        {grupo.repeticiones > 1 ? ` (x${grupo.repeticiones})` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
