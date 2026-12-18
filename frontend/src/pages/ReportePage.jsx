import { useCallback, useEffect, useState } from 'react';
import BarraNavegacion from '../components/BarraNavegacion.jsx';
import { IconoActualizar, IconoDescargar } from '../components/Iconos.jsx';
import {
  formatearBytes,
  formatearNumero,
  porcentaje,
} from '../features/dashboard/utils.js';
import { descargarReportePdf, obtenerReporte } from '../services/reporteApi.js';

const PERFILES = {
  ADMINISTRADOR: 'Administrador',
  ARCHIVISTA: 'Archivista',
  USUARIO_EXTERNO: 'Usuario externo',
};

function fechaReporte(valor) {
  const fecha = valor ? new Date(valor) : new Date();
  if (Number.isNaN(fecha.getTime())) return String(valor ?? '');
  return fecha.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function perfilLegible(perfil) {
  return PERFILES[perfil] ?? perfil ?? '-';
}

function anioDe(valor) {
  if (!valor) return 'Sin registro';
  const cadena = valor instanceof Date ? valor.toISOString() : String(valor);
  return cadena.slice(0, 4) || 'Sin registro';
}

function rangoTemporal(desde, hasta) {
  if (!desde && !hasta) return 'Sin rango registrado';
  return `${anioDe(desde)} - ${anioDe(hasta)}`;
}

function filasDistribucion(items, clave = 'etiqueta') {
  const filas = (items ?? []).map((item) => [
    item[clave] ?? item.etiqueta ?? '-',
    formatearNumero(item.total),
  ]);
  return filas.length > 0 ? filas : [['Sin registros', '0']];
}

function Tabla({ titulo, encabezados, filas, numericas = [] }) {
  return (
    <div className="reporte-tabla-bloque">
      {titulo && <h3>{titulo}</h3>}
      <table className="reporte-tabla">
        <thead>
          <tr>
            {encabezados.map((columna, indice) => (
              <th
                key={`${columna}-${indice}`}
                scope="col"
                className={numericas.includes(indice) ? 'num' : ''}
              >
                {columna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, indiceFila) => (
            <tr key={indiceFila}>
              {fila.map((celda, indiceCelda) => (
                <td
                  key={`${indiceFila}-${indiceCelda}`}
                  className={numericas.includes(indiceCelda) ? 'num' : ''}
                >
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ReportePage() {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' });
  const [descargando, setDescargando] = useState(false);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setEstado((previo) => ({ ...previo, cargando: true, error: '' }));
    setAviso('');
    try {
      const datos = await obtenerReporte();
      setEstado({ cargando: false, datos, error: '' });
    } catch (errorApi) {
      setEstado({
        cargando: false,
        datos: null,
        error: errorApi.message || 'No se pudo cargar el reporte del sistema.',
      });
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const descargar = async () => {
    setDescargando(true);
    setAviso('');
    try {
      await descargarReportePdf();
      setAviso('El reporte PDF se descargó correctamente.');
      setEstado((previo) => (previo.error ? { ...previo, error: '' } : previo));
    } catch (errorApi) {
      setEstado((previo) => ({
        ...previo,
        error: errorApi.message || 'No se pudo descargar el reporte PDF.',
      }));
    } finally {
      setDescargando(false);
    }
  };

  const { cargando, datos, error } = estado;
  const acervo = datos?.acervo ?? {};
  const sistema = datos?.sistema ?? {};
  const distribuciones = datos?.distribuciones ?? {};
  const usuarios = datos?.usuarios;
  const solicitante = datos?.usuarioSolicitante ?? {};

  const totalDocumentos = (Number(acervo.documentos) || 0) + (Number(acervo.anulados) || 0);
  const porcentajeDigitalizacion = porcentaje(acervo.documentos, acervo.digitalizados);
  const rango = rangoTemporal(acervo.desde, acervo.hasta);
  const hayUsuariosReporte = Boolean(
    usuarios &&
      ((usuarios.porPerfil?.length ?? 0) > 0 || (usuarios.lista?.length ?? 0) > 0),
  );
  const numeroObservaciones = hayUsuariosReporte ? 5 : 4;

  const observaciones = [];
  if ((Number(acervo.sinArchivo) || 0) > 0) {
    observaciones.push(
      `Se encuentran ${formatearNumero(acervo.sinArchivo)} documentos activos sin archivo digital; se recomienda programar su digitalización para completar su disponibilidad en línea.`,
    );
  }
  if ((Number(acervo.anulados) || 0) > 0) {
    observaciones.push(
      `Existen ${formatearNumero(acervo.anulados)} documentos anulados que se conservan en el historial y no participan en las consultas activas.`,
    );
  }
  observaciones.push(
    'Se recomienda mantener respaldos periódicos de la base de datos y del repositorio digital, así como revisar los registros de auditoría del sistema.',
  );

  const indicadoresResumen = [
    { etiqueta: 'Documentos activos', valor: formatearNumero(acervo.documentos) },
    { etiqueta: 'Con archivo PDF', valor: formatearNumero(acervo.digitalizados) },
    { etiqueta: 'Sin archivo PDF', valor: formatearNumero(acervo.sinArchivo) },
    { etiqueta: 'Digitalización', valor: `${porcentajeDigitalizacion}%` },
  ];

  return (
    <div className="app-fondo">
      <BarraNavegacion />

      <main className="reporte-pagina">
        <header className="reporte-encabezado">
          <div>
            <p className="encabezado-etiqueta">Reportes institucionales</p>
            <h1 className="reporte-encabezado-titulo">Reporte de estado del sistema</h1>
            <p className="reporte-encabezado-texto">
              Documento formal con el estado operativo, el acervo documental, la estructura
              archivística, los usuarios y la seguridad de SIARC-ARA.
            </p>
          </div>
          <div className="reporte-acciones">
            <button
              type="button"
              className="btn boton-secundario"
              onClick={cargar}
              disabled={cargando || descargando}
            >
              <IconoActualizar size={15} /> Actualizar
            </button>
            <button
              type="button"
              className="btn boton-buscar boton-compacto"
              onClick={descargar}
              disabled={cargando || descargando || !datos}
            >
              <IconoDescargar size={15} /> {descargando ? 'Generando PDF...' : 'Descargar PDF'}
            </button>
          </div>
        </header>

        {error && (
          <div className="alert alert-warning py-2 px-3 small" role="alert">
            {error}
          </div>
        )}

        {aviso && (
          <div className="alert alert-success py-2 px-3 small" role="status">
            {aviso}
          </div>
        )}

        {cargando && !datos ? (
          <div className="reporte-cargando" role="status">
            <span className="spinner-border spinner-border-sm" />
            Generando reporte del sistema...
          </div>
        ) : datos ? (
          <article className="reporte-documento">
            <header className="reporte-portada">
              <div className="reporte-logos">
                <img src="/marcas/logo-ara.png" alt="Archivo Regional de Arequipa" />
                <img src="/marcas/logo-gra.png" alt="Gobierno Regional de Arequipa" />
              </div>
              <p className="reporte-institucion">Archivo Regional de Arequipa</p>
              <p className="reporte-gobierno">Gobierno Regional de Arequipa</p>
              <h2 className="reporte-titulo-principal">Reporte de estado actual del sistema</h2>
              <p className="reporte-subtitulo">Sistema de Consultas Documentarias - SIARC-ARA</p>
              <p className="reporte-descripcion">
                Estado operativo, acervo documental, estructura archivística, usuarios y seguridad
              </p>
            </header>

            <div className="reporte-meta">
              <div>
                <span>Fecha de generación</span>
                <strong>{fechaReporte(datos.generadoEn)}</strong>
              </div>
              <div>
                <span>Solicitado por</span>
                <strong>
                  {solicitante.nombreCompleto ?? 'Sistema'} ({perfilLegible(solicitante.perfil)})
                </strong>
              </div>
              <div>
                <span>Base de datos / esquema</span>
                <strong>
                  {sistema.base ?? '-'} / {sistema.esquema ?? '-'}
                </strong>
              </div>
              <div>
                <span>Motor de base de datos</span>
                <strong>PostgreSQL {sistema.version ?? '-'}</strong>
              </div>
            </div>

            <section className="reporte-seccion">
              <h2>1. Resumen ejecutivo</h2>
              <div className="reporte-kpis">
                {indicadoresResumen.map((indicador) => (
                  <div className="reporte-kpi" key={indicador.etiqueta}>
                    <span>{indicador.etiqueta}</span>
                    <strong>{indicador.valor}</strong>
                  </div>
                ))}
              </div>
              <p>
                El Sistema de Consultas Documentarias del Archivo Regional de Arequipa (SIARC-ARA)
                se encuentra operativo al {fechaReporte(datos.generadoEn)}. El acervo registra{' '}
                {formatearNumero(totalDocumentos)} documentos en total:{' '}
                {formatearNumero(acervo.documentos)} activos y{' '}
                {formatearNumero(acervo.anulados)} anulados. De los documentos activos,{' '}
                {formatearNumero(acervo.digitalizados)} cuentan con archivo digital (
                {porcentajeDigitalizacion}%) y {formatearNumero(acervo.sinArchivo)} permanecen
                pendientes de digitalización. El volumen de los archivos digitales almacenados
                asciende a {formatearBytes(acervo.tamanoBytes)}.
              </p>
              <p>
                La estructura archivística está conformada por {formatearNumero(acervo.titulos)}{' '}
                títulos de escritura, {formatearNumero(acervo.registros)} registros,{' '}
                {formatearNumero(acervo.protocolos)} protocolos, {formatearNumero(acervo.anios)}{' '}
                años de protocolo, {formatearNumero(acervo.fondos)} fondos documentales,{' '}
                {formatearNumero(acervo.repositorios)} repositorios,{' '}
                {formatearNumero(acervo.escribanos)} escribanos y{' '}
                {formatearNumero(acervo.interesados)} interesados vinculados mediante{' '}
                {formatearNumero(acervo.roles)} roles. El rango temporal del acervo activo
                comprende de {anioDe(acervo.desde)} a {anioDe(acervo.hasta)}.
              </p>
            </section>

            <section className="reporte-seccion">
              <h2>2. Estado del acervo documental</h2>
              <Tabla
                encabezados={['Indicador', 'Valor']}
                filas={[
                  ['Documentos activos', formatearNumero(acervo.documentos)],
                  ['Documentos anulados', formatearNumero(acervo.anulados)],
                  [
                    'Documentos con y sin archivo PDF',
                    `${formatearNumero(acervo.digitalizados)} con PDF / ${formatearNumero(acervo.sinArchivo)} sin PDF`,
                  ],
                  ['Documentos digitalizados', formatearNumero(acervo.digitalizados)],
                  ['Documentos sin archivo digital', formatearNumero(acervo.sinArchivo)],
                  ['Porcentaje de digitalización', `${porcentajeDigitalizacion}%`],
                  ['Tamaño de archivos digitales', formatearBytes(acervo.tamanoBytes)],
                  ['Rango temporal', rango],
                  ['Títulos de escritura', formatearNumero(acervo.titulos)],
                  ['Registros', formatearNumero(acervo.registros)],
                  ['Protocolos', formatearNumero(acervo.protocolos)],
                  ['Años de protocolo', formatearNumero(acervo.anios)],
                  ['Fondos documentales', formatearNumero(acervo.fondos)],
                  ['Repositorios', formatearNumero(acervo.repositorios)],
                  ['Escribanos', formatearNumero(acervo.escribanos)],
                  ['Interesados', formatearNumero(acervo.interesados)],
                  ['Roles de interesados', formatearNumero(acervo.roles)],
                ]}
              />
            </section>

            <section className="reporte-seccion">
              <h2>3. Distribución del acervo documental</h2>
              <Tabla
                titulo="3.1 Documentos por año"
                encabezados={['Año', 'Documentos']}
                filas={filasDistribucion(distribuciones.porAnio, 'anio')}
                numericas={[1]}
              />
              <Tabla
                titulo="3.2 Tipología documental"
                encabezados={['Tipología', 'Documentos']}
                filas={filasDistribucion(distribuciones.porTipologia)}
                numericas={[1]}
              />
              <Tabla
                titulo="3.3 Estado de conservación"
                encabezados={['Estado', 'Documentos']}
                filas={filasDistribucion(distribuciones.porConservacion)}
                numericas={[1]}
              />
              <Tabla
                titulo="3.4 Fondos documentales"
                encabezados={['Fondo', 'Documentos']}
                filas={filasDistribucion(distribuciones.porFondo)}
                numericas={[1]}
              />
              <Tabla
                titulo="3.5 Series documentales"
                encabezados={['Serie', 'Documentos']}
                filas={filasDistribucion(distribuciones.porSerie)}
                numericas={[1]}
              />
            </section>

            {hayUsuariosReporte && (
              <section className="reporte-seccion">
                <h2>4. Usuarios</h2>
                {usuarios.porPerfil?.length > 0 && (
                  <Tabla
                    titulo="4.1 Usuarios por perfil"
                    encabezados={['Perfil', 'Cantidad']}
                    filas={usuarios.porPerfil.map((fila) => [
                      perfilLegible(fila.etiqueta),
                      formatearNumero(fila.total),
                    ])}
                    numericas={[1]}
                  />
                )}
                {usuarios.lista?.length > 0 && (
                  <Tabla
                    titulo="4.2 Listado de usuarios"
                    encabezados={['Usuario', 'Nombre completo', 'Correo', 'Perfil', 'Estado']}
                    filas={usuarios.lista.map((usuario) => [
                      usuario.nombreUsuario,
                      usuario.nombreCompleto,
                      usuario.correo,
                      perfilLegible(usuario.perfil),
                      usuario.estado,
                    ])}
                  />
                )}
              </section>
            )}

            <section className="reporte-seccion">
              <h2>{numeroObservaciones}. Observaciones y recomendaciones</h2>
              <p>
                El sistema se encuentra operativo y la digitalización alcanza el{' '}
                {porcentajeDigitalizacion}% del acervo activo. A partir del estado actual se
                formulan las siguientes observaciones:
              </p>
              <ul className="reporte-lista">
                {observaciones.map((observacion) => (
                  <li key={observacion}>{observacion}</li>
                ))}
              </ul>
              <p className="reporte-nota">
                El presente documento constituye un corte del estado del sistema al{' '}
                {fechaReporte(datos.generadoEn)} y fue generado automáticamente por el módulo de
                reportes de SIARC-ARA.
              </p>
            </section>

            <footer className="reporte-pie">
              <p>SIARC-ARA - Documento generado automáticamente</p>
              <p>Archivo Regional de Arequipa - Gobierno Regional de Arequipa</p>
            </footer>
          </article>
        ) : null}
      </main>
    </div>
  );
}
