import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BarraNavegacion from '../components/BarraNavegacion.jsx';
import {
  IconoCarpeta,
  IconoDocumento,
  IconoGrafico,
  IconoHistorial,
  IconoLibro,
  IconoLista,
  IconoUsuario,
} from '../components/Iconos.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { obtenerDashboard } from '../features/dashboard/api.js';
import {
  BarraConservacion,
  BarrasHorizontales,
  GraficoArea,
  GraficoBarras,
  GraficoDonut,
} from '../features/dashboard/components/Graficos.jsx';
import {
  formatearFechaHora,
  formatearFechaHoy,
  formatearHora,
  formatearNumero,
  porcentaje,
} from '../features/dashboard/utils.js';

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

function Medidor({ valor, maximo = 100, texto, tono = 'vino' }) {
  const proporcion = maximo > 0 ? Math.min((Number(valor) / Number(maximo)) * 100, 100) : 0;
  return (
    <div className={`dash-medidor tono-${tono}`}>
      <div className="dash-medidor-pista">
        <span style={{ width: `${proporcion}%` }} />
      </div>
      {texto && <span className="dash-medidor-texto">{texto}</span>}
    </div>
  );
}

function TarjetaKpi({ icono, etiqueta, valor, detalle, tono }) {
  return (
    <article className={`dash-kpi dash-kpi-${tono}`}>
      <div className="dash-kpi-cabecera">
        <span className="dash-kpi-icono">{icono}</span>
        <span className="dash-kpi-etiqueta">{etiqueta}</span>
      </div>
      <strong className="dash-kpi-valor">{formatearNumero(valor)}</strong>
      {detalle && <span className="dash-kpi-detalle">{detalle}</span>}
    </article>
  );
}

function Tarjeta({ titulo, extra, children, className = '' }) {
  return (
    <article className={`dash-card ${className}`}>
      <header className="dash-card-cabecera">
        <h2>{titulo}</h2>
        {extra && <span className="dash-card-extra">{extra}</span>}
      </header>
      <div className="dash-card-cuerpo">{children}</div>
    </article>
  );
}

function Cargando() {
  return (
    <div className="dash-cargando" role="status">
      <span className="dash-spinner" />
      Cargando panel de control...
    </div>
  );
}

export default function InicioPage() {
  const { usuario } = useAuth();
  const rol = usuario?.role;
  const esAdmin = rol === 'admin';
  const nombre = (usuario?.nombres || usuario?.name || usuario?.nombreUsuario || '')
    .replace(/\bSIARC\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const [estado, setEstado] = useState({
    cargando: true,
    actualizando: false,
    datos: null,
    error: null,
    actualizado: null,
  });
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const cargar = useCallback(async (refresco = false) => {
    setEstado((previo) => ({
      ...previo,
      cargando: !previo.datos,
      actualizando: refresco && Boolean(previo.datos),
    }));
    try {
      const datos = await obtenerDashboard();
      if (!montado.current) return;
      setEstado({
        cargando: false,
        actualizando: false,
        datos,
        error: null,
        actualizado: new Date(),
      });
    } catch (error) {
      if (!montado.current) return;
      setEstado((previo) => ({
        ...previo,
        cargando: false,
        actualizando: false,
        error: error.message || 'No se pudo cargar el panel de control.',
      }));
    }
  }, []);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(() => cargar(true), 60_000);
    return () => clearInterval(intervalo);
  }, [cargar]);

  const { cargando, datos, error, actualizado } = estado;
  const acervo = datos?.acervo;
  const distribuciones = datos?.distribuciones;
  const usuarios = datos?.usuarios;
  const actividad = datos?.actividad;

  const saludo = nombre ? `${saludoPara(nombre)}, ${nombre}` : 'Sesión activa';
  const rangoAnios =
    acervo?.desde && acervo?.hasta
      ? `${String(acervo.desde).slice(0, 4)} – ${String(acervo.hasta).slice(0, 4)}`
      : 'Sin rango registrado';

  const kpis = acervo
    ? [
        {
          clave: 'documentos',
          icono: <IconoDocumento size={18} />,
          etiqueta: 'Documentos activos',
          valor: acervo.documentos,
          detalle: `${formatearNumero(acervo.digitalizados)} digitalizados · ${formatearNumero(acervo.sinArchivo)} sin archivo`,
          tono: 'vino',
        },
        {
          clave: 'titulos',
          icono: <IconoLibro size={18} />,
          etiqueta: 'Títulos de escritura',
          valor: acervo.titulos,
          detalle: `${formatearNumero(acervo.interesados)} interesados vinculados`,
          tono: 'dorado',
        },
        {
          clave: 'fondos',
          icono: <IconoCarpeta size={18} />,
          etiqueta: 'Fondos documentales',
          valor: acervo.fondos,
          detalle: `${formatearNumero(acervo.repositorios)} repositorios · ${formatearNumero(acervo.escribanos)} escribanos`,
          tono: 'verde',
        },
        {
          clave: 'registros',
          icono: <IconoLista size={18} />,
          etiqueta: 'Registros',
          valor: acervo.registros,
          detalle: `${formatearNumero(acervo.protocolos)} protocolos · ${formatearNumero(acervo.anios)} años`,
          tono: 'azul',
        },
      ]
    : [];

  const totalConservacion = (distribuciones?.porConservacion ?? []).reduce(
    (acumulado, fila) => acumulado + Number(fila.total || 0),
    0,
  );

  return (
    <div className="app-fondo">
      <BarraNavegacion />

      <main className="dash-panel">
        <header className="dash-cabecera">
          <div className="dash-cabecera-texto">
            <span className="dash-eyebrow">
              <IconoGrafico size={14} />
              Panel de control
            </span>
            <h1>{saludo}</h1>
            <p>{formatearFechaHoy()}</p>
          </div>
        </header>

        {error && (
          <div className="dash-alerta" role="alert">
            {error}
          </div>
        )}

        {cargando && !datos && <Cargando />}

        {datos && (
          <>
            <section className="dash-kpis" aria-label="Indicadores principales">
              {kpis.map((kpi) => (
                <TarjetaKpi key={kpi.clave} {...kpi} />
              ))}
            </section>

            <section className="dash-tira" aria-label="Indicadores secundarios">
              <div>
                <span>Digitalizados</span>
                <strong>
                  {formatearNumero(acervo.digitalizados)}
                  <small>{porcentaje(acervo.documentos, acervo.digitalizados)}%</small>
                </strong>
              </div>
              <div>
                <span>Anulados</span>
                <strong>{formatearNumero(acervo.anulados)}</strong>
              </div>
              <div>
                <span>Cambios registrados</span>
                <strong>{formatearNumero(acervo.cambios)}</strong>
              </div>
              <div>
                <span>Rango documental</span>
                <strong>{rangoAnios}</strong>
              </div>
              {usuarios && (
                <div>
                  <span>Sesiones activas</span>
                  <strong>{formatearNumero(usuarios.sesionesActivas)}</strong>
                </div>
              )}
            </section>

            <section className="dash-grid" aria-label="Gráficos del acervo">
              <Tarjeta
                titulo="Documentos por año"
                extra={rangoAnios}
                className="dash-card-ancho"
              >
                <GraficoBarras
                  datos={distribuciones.porAnio.map((fila) => ({
                    etiqueta: String(fila.anio),
                    valor: fila.total,
                  }))}
                />
              </Tarjeta>

              <Tarjeta titulo="Tipología documental" extra="Documentos activos">
                <GraficoDonut datos={distribuciones.porTipologia} />
              </Tarjeta>

              <Tarjeta
                titulo="Estado de conservación"
                extra={`${formatearNumero(totalConservacion)} documentos`}
              >
                <BarraConservacion datos={distribuciones.porConservacion} />
              </Tarjeta>

              <Tarjeta titulo="Ingresos de los últimos 12 meses" className="dash-card-ancho">
                <GraficoArea datos={distribuciones.ingresosPorMes} />
              </Tarjeta>

              <Tarjeta
                titulo="Fondos documentales"
                extra="Top por documentos"
                className="dash-card-medio"
              >
                <BarrasHorizontales
                  datos={distribuciones.porFondo}
                  vacio="Sin fondos con documentos vinculados."
                />
              </Tarjeta>

              <Tarjeta titulo="Series documentales" extra="Top por documentos">
                <BarrasHorizontales
                  datos={distribuciones.porSerie}
                  vacio="Sin series registradas."
                />
              </Tarjeta>
            </section>

            {esAdmin && (actividad || usuarios) && (
              <section className="dash-grid dash-grid-inferior" aria-label="Resumen administrativo">
                {actividad && (
                  <Tarjeta
                    titulo="Actividad reciente"
                    extra={
                      <>
                        <IconoHistorial size={13} /> {formatearNumero(actividad.hoy)} acciones hoy
                      </>
                    }
                  >
                    <div className="dash-actividad-resumen">
                      <div>
                        <span>Acciones hoy</span>
                        <strong>{formatearNumero(actividad.hoy)}</strong>
                      </div>
                      <div>
                        <span>Últimos 7 días</span>
                        <strong>{formatearNumero(actividad.semana)}</strong>
                      </div>
                      <div>
                        <span>Inicios de sesión hoy</span>
                        <strong>{formatearNumero(actividad.sesionesHoy)}</strong>
                      </div>
                      <div className={actividad.fallosHoy > 0 ? 'dash-alerta-numero' : ''}>
                        <span>Intentos fallidos hoy</span>
                        <strong>{formatearNumero(actividad.fallosHoy)}</strong>
                      </div>
                    </div>

                    {actividad.reciente.length === 0 ? (
                      <p className="dash-vacio">Sin acciones registradas.</p>
                    ) : (
                      <ul className="dash-actividad">
                        {actividad.reciente.map((accion) => (
                          <li key={accion.id}>
                            <span className="dash-actividad-hora">
                              {formatearHora(accion.fechaHora)}
                              <small>{formatearFechaHora(accion.fechaHora)}</small>
                            </span>
                            <span className="dash-actividad-usuario">
                              {accion.usuario?.nombreUsuario ?? 'Sistema'}
                            </span>
                            <span className="dash-actividad-tipo" title={accion.tipoAccion ?? ''}>
                              {etiquetaAccion(accion.tipoAccion)}
                            </span>
                            <span className="dash-actividad-descripcion" title={accion.descripcion}>
                              {accion.descripcion}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <Link to="/auditoria" className="dash-enlace">
                      Ver auditoría completa
                    </Link>
                  </Tarjeta>
                )}

                {usuarios && (
                  <Tarjeta titulo="Usuarios" extra={`${usuarios.total} en total`}>
                    <div className="dash-usuarios-resumen">
                      <div>
                        <span>Activos</span>
                        <strong>{formatearNumero(usuarios.activos)}</strong>
                      </div>
                      <div>
                        <span>Inactivos</span>
                        <strong>{formatearNumero(usuarios.inactivos)}</strong>
                      </div>
                      <div>
                        <span>Bloqueados</span>
                        <strong>{formatearNumero(usuarios.bloqueados)}</strong>
                      </div>
                      <div>
                        <span>Sesiones</span>
                        <strong>{formatearNumero(usuarios.sesionesActivas)}</strong>
                      </div>
                    </div>
                    <ul className="dash-perfiles">
                      {usuarios.porPerfil.map((fila) => (
                        <li key={fila.etiqueta}>
                          <IconoUsuario size={14} />
                          <span>{fila.etiqueta.replace(/_/g, ' ').toLowerCase()}</span>
                          <strong>{formatearNumero(fila.total)}</strong>
                          <Medidor
                            valor={fila.total}
                            maximo={usuarios.total}
                            tono="vino"
                          />
                        </li>
                      ))}
                    </ul>
                    <Link to="/usuarios" className="dash-enlace">
                      Gestionar usuarios
                    </Link>
                  </Tarjeta>
                )}
              </section>
            )}

            <footer className="dash-pie">
              <span>
                {actualizado
                  ? `Actualizado a las ${formatearHora(actualizado.toISOString())}`
                  : 'Panel de control'}
              </span>
              <span>Los indicadores se actualizan automáticamente cada 60 segundos.</span>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
