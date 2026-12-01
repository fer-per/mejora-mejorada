import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BarraNavegacion from '../components/BarraNavegacion.jsx';
import {
  IconoAlerta,
  IconoCarpeta,
  IconoCapas,
  IconoDocumento,
  IconoEtiqueta,
  IconoHistorial,
  IconoLibro,
  IconoLista,
  IconoPersonas,
  IconoPluma,
  IconoUsuario,
} from '../components/Iconos.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { listarAuditoria, listarUsuarios } from '../services/api.js';
import { obtenerResumenGestion } from '../services/gestionApi.js';

const ETIQUETA_PERFIL = {
  admin: 'Administrador',
  archivero: 'Archivista',
  viewer: 'Usuario externo',
};

const METRICAS_DOCUMENTALES = [
  {
    clave: 'documentos',
    etiqueta: 'Documentos activos',
    ayuda: 'Disponibles para consulta en el repositorio',
    Icono: IconoDocumento,
    tono: 'vino',
  },
  {
    clave: 'anulados',
    etiqueta: 'Documentos anulados',
    ayuda: 'Con anulación lógica registrada',
    Icono: IconoAlerta,
    tono: 'alerta',
  },
  {
    clave: 'fondos',
    etiqueta: 'Fondos',
    ayuda: 'Instituciones productoras del acervo',
    Icono: IconoCarpeta,
    tono: 'dorado',
  },
  {
    clave: 'protocolos',
    etiqueta: 'Protocolos',
    ayuda: 'Volúmenes notariales descritos',
    Icono: IconoCapas,
    tono: 'vino',
  },
  {
    clave: 'registros',
    etiqueta: 'Registros',
    ayuda: 'Unidades documentales organizadas',
    Icono: IconoLista,
    tono: 'dorado',
  },
  {
    clave: 'titulos',
    etiqueta: 'Títulos',
    ayuda: 'Escrituras y títulos descritos',
    Icono: IconoEtiqueta,
    tono: 'verde',
  },
  {
    clave: 'escribanos',
    etiqueta: 'Escribanos',
    ayuda: 'Autores de los protocolos',
    Icono: IconoPluma,
    tono: 'vino',
  },
  {
    clave: 'interesados',
    etiqueta: 'Interesados',
    ayuda: 'Personas vinculadas a las escrituras',
    Icono: IconoPersonas,
    tono: 'verde',
  },
];

const MENSAJE_ERROR = 'No se pudo cargar esta información.';

function formatearFecha(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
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

function SeccionError({ mensaje }) {
  return (
    <div className="alert alert-danger py-2 px-3 small mb-0" role="alert">
      {mensaje}
    </div>
  );
}

function MetricaDocumental({ metrica, valor }) {
  const Icono = metrica.Icono;
  return (
    <article className={`inicio-metrica-card tono-${metrica.tono}`}>
      <span className="inicio-metrica-icono" aria-hidden="true">
        <Icono size={30} />
      </span>
      <div className="inicio-metrica-contenido">
        <span className="inicio-metrica-numero">{valor ?? '—'}</span>
        <span className="inicio-metrica-etiqueta">{metrica.etiqueta}</span>
        <span className="inicio-metrica-ayuda">{metrica.ayuda}</span>
      </div>
    </article>
  );
}

function MetricaUsuario({ numero, etiqueta, detalle, tono }) {
  return (
    <div className={`inicio-usuario-card tono-${tono}`}>
      <span className="inicio-usuario-numero">{numero ?? '—'}</span>
      <span className="inicio-usuario-etiqueta">{etiqueta}</span>
      <span className="inicio-usuario-detalle">{detalle}</span>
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

  const accesos = [
    {
      to: '/busqueda',
      etiqueta: 'Consultar documentos',
      descripcion: 'Búsqueda simple y avanzada en el repositorio digital.',
      Icono: IconoLibro,
    },
  ];
  if (puedeGestionar) {
    accesos.push({
      to: '/gestion',
      etiqueta: 'Gestión documental',
      descripcion: 'Documentos, jerarquía archivística, duplicados e historial.',
      Icono: IconoDocumento,
    });
    accesos.push({
      to: '/ingesta',
      etiqueta: 'Ingesta documental',
      descripcion: 'Registro individual, masivo y vinculación de acervo.',
      Icono: IconoPluma,
    });
  }
  if (esAdmin) {
    accesos.push({
      to: '/usuarios',
      etiqueta: 'Usuarios',
      descripcion: 'Cuentas, perfiles, estados y control de acceso.',
      Icono: IconoUsuario,
    });
    accesos.push({
      to: '/auditoria',
      etiqueta: 'Auditoría',
      descripcion: 'Historial de acciones y trazabilidad del sistema.',
      Icono: IconoHistorial,
    });
  }

  return (
    <div className="app-fondo">
      <BarraNavegacion />

      <main className="contenedor-busqueda contenedor-ancho contenedor-inicio">
        <section className="inicio-hero">
          <div className="inicio-hero-texto">
            <p className="inicio-hero-etiqueta">Panel principal · {perfil}</p>
            <h1 className="inicio-hero-titulo">Bienvenido{nombre ? `, ${nombre}` : ''}</h1>
            <p className="inicio-hero-descripcion">
              {puedeGestionar
                ? 'Consulte el estado del acervo documental y acceda a los módulos de trabajo de su perfil.'
                : 'Acceda al repositorio digital del Archivo Regional de Arequipa para consultar documentos.'}
            </p>
          </div>
          <div className="inicio-hero-lateral">
            <span className="inicio-hero-rol">{perfil}</span>
            <span className="inicio-hero-fecha">{formatearFechaHoy()}</span>
          </div>
        </section>

        <section className="inicio-seccion" aria-labelledby="inicio-accesos">
          <div className="inicio-cabecera-seccion">
            <h2 id="inicio-accesos" className="inicio-subtitulo">Accesos rápidos</h2>
            <span className="inicio-cabecera-nota">Seleccione un módulo para comenzar</span>
          </div>
          <div className="inicio-accesos-grid">
            {accesos.map((acceso) => {
              const Icono = acceso.Icono;
              return (
                <Link key={acceso.to} to={acceso.to} className="inicio-acceso-card">
                  <span className="inicio-acceso-icono" aria-hidden="true">
                    <Icono size={28} />
                  </span>
                  <span className="inicio-acceso-contenido">
                    <span className="inicio-acceso-titulo">{acceso.etiqueta}</span>
                    <span className="inicio-acceso-descripcion">{acceso.descripcion}</span>
                  </span>
                  <span className="inicio-acceso-flecha" aria-hidden="true">→</span>
                </Link>
              );
            })}
          </div>
        </section>

        {puedeGestionar && (
          <section className="inicio-seccion" aria-labelledby="inicio-acervo">
            <div className="inicio-cabecera-seccion">
              <div>
                <h2 id="inicio-acervo" className="inicio-subtitulo">Acervo documental</h2>
                <p className="inicio-cabecera-descripcion">
                  Cantidad de registros organizados según la jerarquía archivística.
                </p>
              </div>
              <Link to="/gestion" className="inicio-enlace">Administrar acervo →</Link>
            </div>
            {cargando && <p className="text-muted small" role="status">Cargando resumen del acervo...</p>}
            {errores.resumen && <SeccionError mensaje={errores.resumen} />}
            {datos.resumen && (
              <div className="inicio-metricas-grid">
                {METRICAS_DOCUMENTALES.map((metrica) => (
                  <MetricaDocumental
                    key={metrica.clave}
                    metrica={metrica}
                    valor={datos.resumen[metrica.clave]}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {esAdmin && (
          <div className="inicio-dos-columnas">
            <section className="inicio-panel" aria-labelledby="inicio-usuarios">
              <div className="inicio-cabecera-seccion">
                <h2 id="inicio-usuarios" className="inicio-subtitulo">Usuarios</h2>
                <Link to="/usuarios" className="inicio-enlace">Gestionar →</Link>
              </div>
              {cargando && <p className="text-muted small" role="status">Cargando usuarios...</p>}
              {errores.usuariosActivos && <SeccionError mensaje={errores.usuariosActivos} />}
              {errores.usuariosInactivos && <SeccionError mensaje={errores.usuariosInactivos} />}
              {(datos.usuariosActivos || datos.usuariosInactivos) && (
                <div className="inicio-usuarios-grid">
                  <MetricaUsuario
                    numero={datos.usuariosActivos?.total}
                    etiqueta="Usuarios activos"
                    detalle="Con acceso habilitado al sistema"
                    tono="verde"
                  />
                  <MetricaUsuario
                    numero={datos.usuariosInactivos?.total}
                    etiqueta="Usuarios inactivos"
                    detalle="Cuentas deshabilitadas"
                    tono="alerta"
                  />
                </div>
              )}
            </section>

            <section className="inicio-panel" aria-labelledby="inicio-actividad">
              <div className="inicio-cabecera-seccion">
                <h2 id="inicio-actividad" className="inicio-subtitulo">Actividad reciente</h2>
                <Link to="/auditoria" className="inicio-enlace">Ver auditoría completa →</Link>
              </div>
              {cargando && <p className="text-muted small" role="status">Cargando actividad...</p>}
              {errores.actividad && <SeccionError mensaje={errores.actividad} />}
              {datos.actividad && datos.actividad.resultados.length === 0 && (
                <p className="text-muted small mb-0">Aún no hay acciones registradas.</p>
              )}
              {datos.actividad && datos.actividad.resultados.length > 0 && (
                <ul className="list-group list-group-flush inicio-actividad-lista">
                  {datos.actividad.resultados.map((accion) => (
                    <li key={accion.id} className="list-group-item inicio-actividad-item">
                      <span className="inicio-actividad-descripcion">{accion.descripcion}</span>
                      <span className="inicio-actividad-meta">
                        {accion.usuario?.nombreUsuario ?? 'Sistema'} · {formatearFecha(accion.fechaHora)}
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
