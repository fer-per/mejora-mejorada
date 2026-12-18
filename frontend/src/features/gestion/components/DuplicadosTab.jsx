import { useEffect, useState } from 'react';
import { useEstadoPersistente } from '../../../hooks/useEstadoPersistente.js';
import { IconoActualizar, IconoDocumento } from '../../../components/Iconos.jsx';
import { useAvisos } from '../hooks/useAvisos.js';
import { useDuplicadosGestion } from '../hooks/useDuplicadosGestion.js';
import Avisos from './Avisos.jsx';
import EditarAgruparModal from './EditarAgruparModal.jsx';

const POR_PAGINA = 20;
const CATEGORIAS_CON_NOMBRE = new Set(['escribanos', 'interesados']);

function textoValor(valor, respaldo = 'No registrado') {
  if (valor === null || valor === undefined || String(valor).trim() === '') return respaldo;
  return String(valor);
}

function pluralizar(cantidad, singular, plural) {
  const numero = Number(cantidad ?? 0);
  const seguro = Number.isFinite(numero) ? numero : 0;
  return `${seguro} ${seguro === 1 ? singular : plural}`;
}

const CATEGORIAS = [
  {
    id: 'protocolos',
    etiqueta: 'Protocolos',
    descripcion: 'Protocolos con el mismo número dentro de un mismo fondo.',
    criterio: 'el fondo y el número de protocolo',
    tituloGrupo: (grupo) => `Protocolo N.º ${textoValor(grupo.numero, 'sin número')}`,
    subtituloGrupo: (grupo) => `Fondo: ${textoValor(grupo.fondo)}`,
    nombreEntidad: () => 'Ficha del protocolo',
    detallesEntidad: (entidad) => [
      pluralizar(entidad.anios, 'año', 'años'),
      pluralizar(entidad.registros, 'registro', 'registros'),
    ],
  },
  {
    id: 'escribanos',
    etiqueta: 'Escribanos',
    descripcion: 'Escribanos con el mismo nombre dentro de un mismo fondo.',
    criterio: 'el fondo y el nombre del escribano',
    tituloGrupo: (grupo) => textoValor(
      grupo.entidades?.[0]?.nombre ?? grupo.nombreNormalizado,
      'Escribano sin nombre',
    ),
    subtituloGrupo: (grupo) => `Fondo: ${textoValor(grupo.fondo)}`,
    nombreEntidad: (entidad) => textoValor(entidad.nombre, 'Escribano sin nombre'),
    detallesEntidad: (entidad) => [pluralizar(entidad.protocolos, 'protocolo', 'protocolos')],
  },
  {
    id: 'registros',
    etiqueta: 'Registros',
    descripcion: 'Registros que comparten número dentro del mismo año y protocolo.',
    criterio: 'el año, el protocolo y el número de registro',
    tituloGrupo: (grupo) => `Registro N.º ${textoValor(grupo.numero, 'sin número')}`,
    subtituloGrupo: (grupo) => (
      `Año ${textoValor(grupo.anio, 'no registrado')} · Protocolo N.º ${textoValor(grupo.protocolo, 'no registrado')}`
    ),
    nombreEntidad: () => 'Ficha del registro',
    detallesEntidad: (entidad) => [pluralizar(entidad.titulos, 'título', 'títulos')],
  },
  {
    id: 'interesados',
    etiqueta: 'Interesados',
    descripcion: 'Personas o instituciones con el mismo nombre y documento.',
    criterio: 'el nombre y el documento',
    tituloGrupo: (grupo) => textoValor(
      grupo.entidades?.[0]?.nombre ?? grupo.nombreNormalizado,
      'Interesado sin nombre',
    ),
    subtituloGrupo: (grupo) => `Documento: ${textoValor(grupo.documento)}`,
    nombreEntidad: (entidad) => textoValor(entidad.nombre, 'Interesado sin nombre'),
    detallesEntidad: (entidad) => [pluralizar(entidad.roles, 'vínculo', 'vínculos')],
  },
];

export default function DuplicadosTab({ esAdmin = false }) {
  const { duplicados, cargando, error, recargar } = useDuplicadosGestion();
  const [categoriaGuardada, setCategoria] = useEstadoPersistente(
    'gestion.duplicados.categoria',
    CATEGORIAS[0].id,
  );
  const categoria = CATEGORIAS.find((item) => item.id === categoriaGuardada) ?? CATEGORIAS[0];
  const [pagina, setPagina] = useState(1);
  const [grupoAEditar, setGrupoAEditar] = useState(null);
  const avisos = useAvisos();

  useEffect(() => {
    setPagina(1);
  }, [categoria.id, duplicados]);

  const finalizarAgrupacion = (mensaje, esError) => {
    setGrupoAEditar(null);
    if (esError) avisos.setError(mensaje);
    else avisos.setExito(mensaje);
    recargar();
  };

  const actualizar = () => {
    avisos.limpiar();
    recargar();
  };

  const totales = duplicados?.totales ?? {};
  const grupos = duplicados?.[categoria.id] ?? [];
  const totalCategoria = totales[categoria.id] ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(grupos.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicioPagina = (paginaActual - 1) * POR_PAGINA;
  const gruposPagina = grupos.slice(inicioPagina, inicioPagina + POR_PAGINA);

  return (
    <>
      <Avisos error={avisos.error || error} exito={avisos.exito} />

      <section className="panel-busqueda">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-5 col-lg-4">
            <label htmlFor="duplicados-categoria" className="form-label filtro-label">
              Tipo de duplicado
            </label>
            <select
              id="duplicados-categoria"
              className="form-select filtro-control"
              value={categoria.id}
              onChange={(evento) => {
                setCategoria(evento.target.value);
                setPagina(1);
              }}
            >
              {CATEGORIAS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.etiqueta} ({totales[item.id] ?? 0})
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4 col-lg-5">
            <p className="duplicados-selector-ayuda">
              Seleccione una categoría para revisar los grupos detectados. La detección es automática
              y no modifica datos.
            </p>
          </div>
          <div className="col-12 col-md-3 d-flex justify-content-md-end">
            <button
              type="button"
              className="btn btn-sm boton-secundario duplicados-actualizar"
              onClick={actualizar}
              disabled={cargando}
            >
              <IconoActualizar size={16} className={cargando ? 'duplicados-girar' : undefined} />
              {cargando ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>
        </div>
      </section>

      <section className="panel-resultados mt-4" aria-busy={cargando}>
        <div className="resultados-barra">
          <div>
            <p className="resultados-titulo">
              {categoria.etiqueta}
              {duplicados ? ` · ${totalCategoria} ${totalCategoria === 1 ? 'grupo' : 'grupos'}` : ''}
            </p>
            <p className="resultados-subtitulo">
              {categoria.descripcion} Coinciden en {categoria.criterio}.
            </p>
          </div>
        </div>

        {!duplicados && cargando ? (
          <div className="estado-resultados">
            <div className="spinner-border text-secondary" role="status" />
            <p>Revisando posibles duplicados...</p>
          </div>
        ) : !duplicados ? (
          <div className="estado-resultados">
            <h3>No se pudo cargar la revisión</h3>
            <p>Intente actualizar nuevamente para consultar los duplicados.</p>
            <button type="button" className="btn btn-sm boton-secundario" onClick={actualizar}>
              Reintentar
            </button>
          </div>
        ) : grupos.length === 0 ? (
          <div className="estado-resultados">
            <div className="estado-icono"><IconoDocumento size={26} /></div>
            <h3>Sin duplicados de {categoria.etiqueta.toLowerCase()}</h3>
            <p>No se encontraron grupos que coincidan en {categoria.criterio}.</p>
          </div>
        ) : (
          <>
            {grupos.length < totalCategoria && (
              <p className="duplicados-limite" role="status">
                Se encontraron {totalCategoria} grupos; por volumen se muestran los primeros {grupos.length}.
              </p>
            )}

            <div className="duplicados-lista">
              {gruposPagina.map((grupo, indice) => (
                <details
                  className="duplicados-grupo"
                  key={`${categoria.id}-${grupo.fondo ?? ''}-${grupo.numero ?? ''}-${indice}`}
                >
                  <summary className="duplicados-grupo-resumen">
                    <span className="duplicados-grupo-principal">
                      <span className="duplicados-grupo-titulo">{categoria.tituloGrupo(grupo)}</span>
                      <span className="duplicados-grupo-subtitulo">{categoria.subtituloGrupo(grupo)}</span>
                    </span>
                    <span className="duplicados-grupo-meta">
                      <span className="duplicados-grupo-cantidad">
                        {grupo.cantidad} {grupo.cantidad === 1 ? 'ficha' : 'fichas'}
                      </span>
                      <span className="duplicados-grupo-accion">
                        <span className="duplicados-ver">Ver registros</span>
                        <span className="duplicados-ocultar">Ocultar</span>
                      </span>
                    </span>
                  </summary>
                  <div className="duplicados-grupo-cuerpo">
                    <div className="tabla-usuarios-contenedor">
                      <table className="table tabla-usuarios duplicados-tabla-entidades align-middle">
                        <thead>
                          <tr>
                            <th scope="col" className="duplicados-col-id">ID</th>
                            <th scope="col">Ficha</th>
                            <th scope="col">Detalles</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(grupo.entidades ?? []).map((entidad) => (
                            <tr key={entidad.id}>
                              <td className="duplicados-col-id">#{entidad.id}</td>
                              <td className="duplicados-entidad-nombre">
                                {categoria.nombreEntidad(entidad)}
                              </td>
                              <td className="duplicados-entidad-detalle">
                                {categoria.detallesEntidad(entidad).join(' · ')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {esAdmin && (
                      <div className="duplicados-grupo-pie">
                        <p>
                          {CATEGORIAS_CON_NOMBRE.has(categoria.id)
                            ? 'Puede conservar una ficha, corregir su nombre y fusionar las demás en ella.'
                            : 'Puede conservar una ficha y fusionar las demás en ella.'}
                        </p>
                        <button
                          type="button"
                          className="btn btn-sm boton-secundario"
                          onClick={() => {
                            avisos.limpiar();
                            setGrupoAEditar({ categoria, grupo });
                          }}
                        >
                          Editar y agrupar en uno
                        </button>
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>

            {totalPaginas > 1 && (
              <nav className="paginacion duplicados-paginacion" aria-label="Paginación de duplicados">
                <button
                  type="button"
                  className="btn btn-sm boton-pagina"
                  disabled={paginaActual <= 1 || cargando}
                  onClick={() => setPagina((valor) => Math.max(1, valor - 1))}
                >
                  Anterior
                </button>
                <span className="small text-muted align-self-center">
                  Página {paginaActual} de {totalPaginas}
                </span>
                <button
                  type="button"
                  className="btn btn-sm boton-pagina"
                  disabled={paginaActual >= totalPaginas || cargando}
                  onClick={() => setPagina((valor) => Math.min(totalPaginas, valor + 1))}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
      </section>

      {grupoAEditar && (
        <EditarAgruparModal
          categoria={grupoAEditar.categoria}
          grupo={grupoAEditar.grupo}
          onClose={() => setGrupoAEditar(null)}
          onCompleted={(mensaje) => finalizarAgrupacion(mensaje, false)}
          onPartial={(mensaje) => finalizarAgrupacion(mensaje, true)}
        />
      )}
    </>
  );
}
