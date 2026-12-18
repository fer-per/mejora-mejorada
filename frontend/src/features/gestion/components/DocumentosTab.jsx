import { useEffect, useMemo, useRef, useState } from 'react';
import { useEstadoPersistente } from '../../../hooks/useEstadoPersistente.js';
import {
  IconoBuscar,
  IconoDocumento,
  IconoFiltro,
  IconoHistorial,
  IconoOjo,
} from '../../../components/Iconos.jsx';
import ModalVisorDocumento from '../../../components/ModalVisorDocumento.jsx';
import { obtenerCatalogos } from '../../../services/api.js';
import {
  anularDocumento,
  listarHistorialDocumento,
  restaurarDocumento,
} from '../../../services/gestionApi.js';
import { FILTROS_DOCUMENTOS_INICIALES } from '../constants.js';
import { useAvisos } from '../hooks/useAvisos.js';
import { useDocumentosGestion } from '../hooks/useDocumentosGestion.js';
import { calcularPaginas, paginasTotales } from '../utils.js';
import Avisos from './Avisos.jsx';
import EdicionMasivaModal from './EdicionMasivaModal.jsx';
import EditarDocumentoModal from './EditarDocumentoModal.jsx';
import HistorialModal from './HistorialModal.jsx';
import ReemplazoModal from './ReemplazoModal.jsx';

const POR_PAGINA = 15;

export default function DocumentosTab({
  esAdmin,
  onCambio,
  documentoInicial = null,
  onCerrarDocumento,
}) {
  const [entrada, setEntrada] = useEstadoPersistente('gestion.documentos.entrada', '');
  const [filtros, setFiltros] = useEstadoPersistente(
    'gestion.documentos.filtros',
    FILTROS_DOCUMENTOS_INICIALES,
  );
  const [catalogos, setCatalogos] = useState({
    fondos: [],
    series: [],
    tipologias: [],
    conservaciones: [],
  });
  const [pagina, setPagina] = useEstadoPersistente('gestion.documentos.pagina', 1);
  const [seleccion, setSeleccion] = useEstadoPersistente('gestion.documentos.seleccion', []);
  const [documentoEditando, setDocumentoEditando] = useState(() => documentoInicial);
  const [historial, setHistorial] = useState(null);
  const [idsMasiva, setIdsMasiva] = useState(null);
  const [documentoReemplazo, setDocumentoReemplazo] = useState(null);
  const [documentoVisor, setDocumentoVisor] = useState(null);
  const avisos = useAvisos();

  const { datos, cargando, error: errorCarga, recargar } = useDocumentosGestion({
    filtros,
    pagina,
    porPagina: POR_PAGINA,
  });

  useEffect(() => {
    if (documentoInicial) setDocumentoEditando(documentoInicial);
  }, [documentoInicial]);

  useEffect(() => {
    let activo = true;
    obtenerCatalogos()
      .then((datos) => {
        if (!activo) return;
        setCatalogos({
          fondos: datos.fondos ?? [],
          series: datos.series ?? [],
          tipologias: datos.tipologias ?? [],
          conservaciones: datos.conservaciones ?? [],
        });
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  const controlSeleccion = useRef({ filtros, pagina });
  useEffect(() => {
    const previo = controlSeleccion.current;
    if (previo.filtros === filtros && previo.pagina === pagina) return;
    controlSeleccion.current = { filtros, pagina };
    setSeleccion([]);
  }, [pagina, filtros, setSeleccion]);

  const totalPaginas = paginasTotales(datos, POR_PAGINA);
  const idsPagina = useMemo(() => datos.resultados.map((documento) => documento.id), [datos.resultados]);
  const seleccionados = useMemo(
    () => seleccion.filter((id) => idsPagina.includes(id)),
    [seleccion, idsPagina],
  );
  const todosSeleccionados = idsPagina.length > 0 && seleccionados.length === idsPagina.length;
  const paginas = useMemo(() => calcularPaginas(pagina, totalPaginas), [pagina, totalPaginas]);

  const refrescar = (mensaje) => {
    recargar();
    onCambio();
    if (mensaje) avisos.setExito(mensaje);
  };

  const cerrarEditor = () => {
    setDocumentoEditando(null);
    onCerrarDocumento?.();
  };

  const aplicarFiltros = (evento) => {
    evento.preventDefault();
    setPagina(1);
    setFiltros({ ...filtros, texto: entrada.trim() });
  };

  const limpiarFiltros = () => {
    setEntrada('');
    setFiltros(FILTROS_DOCUMENTOS_INICIALES);
    setPagina(1);
  };

  const alternarSeleccion = (id) => {
    setSeleccion((actual) => (actual.includes(id) ? actual.filter((valor) => valor !== id) : [...actual, id]));
  };

  const alternarTodos = () => {
    setSeleccion(todosSeleccionados ? [] : idsPagina);
  };

  const abrirHistorial = async (documento) => {
    avisos.limpiar();
    try {
      const respuesta = await listarHistorialDocumento(documento.id, { porPagina: 100 });
      setHistorial({
        titulo: `Historial del documento #${documento.id}`,
        filas: respuesta.resultados ?? [],
        idDocumento: documento.id,
      });
    } catch (errorApi) {
      avisos.setError(errorApi.message);
    }
  };

  const anular = async (documento) => {
    const motivo = window.prompt(`Motivo de anulación del documento #${documento.id}:`);
    if (!motivo || !motivo.trim()) return;
    avisos.limpiar();
    try {
      await anularDocumento(documento.id, motivo.trim());
      setSeleccion([]);
      refrescar(`Se anuló el documento #${documento.id}.`);
    } catch (errorApi) {
      avisos.setError(errorApi.message);
    }
  };

  const restaurar = async (documento) => {
    if (!window.confirm(`¿Restaurar el documento #${documento.id}?`)) return;
    avisos.limpiar();
    try {
      await restaurarDocumento(documento.id);
      refrescar(`Se restauró el documento #${documento.id}.`);
    } catch (errorApi) {
      avisos.setError(errorApi.message);
    }
  };

  const opcionesConservacion = catalogos.conservaciones.length > 0
    ? catalogos.conservaciones
    : ['Bueno', 'Regular', 'Malo'];

  return (
    <>
      <Avisos error={avisos.error || errorCarga} exito={avisos.exito} />

      <section className="panel-busqueda">
        <form className="row g-3 align-items-end" onSubmit={aplicarFiltros}>
          <div className="col-12 col-lg-4">
            <label htmlFor="gestion-texto" className="form-label filtro-label">Texto libre</label>
            <div className="buscador-input">
              <IconoBuscar size={17} />
              <input
                id="gestion-texto"
                type="search"
                className="form-control"
                placeholder="Título, registro, ID o descriptor"
                value={entrada}
                onChange={(evento) => setEntrada(evento.target.value)}
                maxLength={200}
              />
            </div>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="gestion-fondo" className="form-label filtro-label">Fondo</label>
            <select
              id="gestion-fondo"
              className="form-select filtro-control"
              value={filtros.fondo}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, fondo: evento.target.value });
              }}
            >
              <option value="">Todos los fondos</option>
              {catalogos.fondos.map((fondo) => (
                <option key={fondo.id} value={fondo.id}>{fondo.denominacion}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="gestion-serie" className="form-label filtro-label">Serie documental</label>
            <select
              id="gestion-serie"
              className="form-select filtro-control"
              value={filtros.serie}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, serie: evento.target.value });
              }}
            >
              <option value="">Todas las series</option>
              {catalogos.series.map((serie) => (
                <option key={serie} value={serie}>{serie}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <label htmlFor="gestion-tipologia" className="form-label filtro-label">Título/Escritura</label>
            <select
              id="gestion-tipologia"
              className="form-select filtro-control"
              value={filtros.tipologia}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, tipologia: evento.target.value });
              }}
            >
              <option value="">Todos</option>
              {catalogos.tipologias.map((tipologia) => (
                <option key={tipologia} value={tipologia}>{tipologia}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <label htmlFor="gestion-conservacion" className="form-label filtro-label">Estado de conservación</label>
            <select
              id="gestion-conservacion"
              className="form-select filtro-control"
              value={filtros.conservacion}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, conservacion: evento.target.value });
              }}
            >
              <option value="">Todos los estados</option>
              {opcionesConservacion.map((estado) => (
                <option key={estado} value={estado}>{estado}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-lg-3">
            <label htmlFor="gestion-con-pdf" className="form-label filtro-label">PDF</label>
            <select
              id="gestion-con-pdf"
              className="form-select filtro-control"
              value={filtros.con_pdf ?? ''}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, con_pdf: evento.target.value });
              }}
            >
              <option value="">Todos</option>
              <option value="con">Con PDF</option>
              <option value="sin">Sin PDF</option>
            </select>
          </div>
          <div className="col-6 col-lg-3">
            <label htmlFor="gestion-estado" className="form-label filtro-label">Estado</label>
            <select
              id="gestion-estado"
              className="form-select filtro-control"
              value={filtros.estado}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, estado: evento.target.value });
              }}
            >
              <option value="activos">Activos</option>
              <option value="anulados">Anulados</option>
              <option value="todos">Todos</option>
            </select>
          </div>
          <div className="col-6 col-lg-3">
            <label htmlFor="gestion-orden" className="form-label filtro-label">Orden</label>
            <select
              id="gestion-orden"
              className="form-select filtro-control"
              value={filtros.orden}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, orden: evento.target.value });
              }}
            >
              <option value="fecha">Más recientes</option>
              <option value="antiguo">Más antiguos</option>
              <option value="titulo">Título</option>
              <option value="relevancia">Relevancia</option>
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <label htmlFor="gestion-fecha-desde" className="form-label filtro-label">Fecha desde</label>
            <input
              id="gestion-fecha-desde"
              type="date"
              className="form-control filtro-control"
              value={filtros.fecha_desde}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, fecha_desde: evento.target.value });
              }}
            />
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <label htmlFor="gestion-fecha-hasta" className="form-label filtro-label">Fecha hasta</label>
            <input
              id="gestion-fecha-hasta"
              type="date"
              className="form-control filtro-control"
              value={filtros.fecha_hasta}
              onChange={(evento) => {
                setPagina(1);
                setFiltros({ ...filtros, fecha_hasta: evento.target.value });
              }}
            />
          </div>
          <div className="col-12 col-lg-6 d-flex gap-2 justify-content-end">
            <button type="button" className="btn boton-secundario" onClick={limpiarFiltros}>
              Limpiar filtros
            </button>
            <button type="submit" className="btn boton-buscar boton-compacto">
              <IconoFiltro size={15} /> Aplicar filtros
            </button>
          </div>
        </form>
      </section>

      <section className="panel-resultados mt-4">
        <div className="resultados-barra">
          <div>
            <p className="resultados-titulo">
              {datos.total} {datos.total === 1 ? 'documento' : 'documentos'}
            </p>
            {totalPaginas > 1 && <p className="resultados-subtitulo">Página {pagina} de {totalPaginas}</p>}
          </div>
          {seleccionados.length > 0 && (
            <button type="button" className="btn boton-buscar boton-compacto" onClick={() => setIdsMasiva(seleccionados)}>
              Editar selección ({seleccionados.length})
            </button>
          )}
        </div>

        {cargando ? (
          <div className="estado-resultados">
            <div className="spinner-border text-secondary" role="status" />
            <p>Cargando documentos...</p>
          </div>
        ) : datos.resultados.length === 0 ? (
          <div className="estado-resultados">
            <div className="estado-icono"><IconoDocumento size={26} /></div>
            <h3>Sin documentos</h3>
            <p>No se encontraron documentos con los criterios seleccionados.</p>
          </div>
        ) : (
          <div className="tabla-usuarios-contenedor">
            <p className="tabla-scroll-aviso">Desplace horizontalmente para ver todas las columnas.</p>
            <table className="table tabla-usuarios align-middle">
              <thead>
                <tr>
                  <th scope="col">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={todosSeleccionados}
                      onChange={alternarTodos}
                      aria-label="Seleccionar todos los documentos de la página"
                    />
                  </th>
                  <th scope="col">ID único</th>
                  <th scope="col">Título/Escritura</th>
                  <th scope="col">Fondo / año</th>
                  <th scope="col">Conservación</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {datos.resultados.map((documento) => (
                  <tr key={documento.id}>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={seleccionados.includes(documento.id)}
                        onChange={() => alternarSeleccion(documento.id)}
                        aria-label={`Seleccionar documento ${documento.idUnico ?? documento.codigo}`}
                      />
                    </td>
                    <td className="usuario-codigo">{documento.idUnico ?? documento.codigo}</td>
                    <td>{documento.tipologia ?? '—'}</td>
                    <td className="small">{documento.fondo} / {documento.anio ?? '—'}</td>
                    <td>{documento.conservacion ?? '—'}</td>
                    <td>
                      <span className={`insignia-estado ${documento.anulado ? 'inactivo' : 'activo'}`}>
                        {documento.anulado ? 'Anulado' : 'Activo'}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="acciones-usuario flex-wrap justify-content-end">
                        <button
                          type="button"
                          className="btn btn-sm boton-secundario"
                          onClick={() => setDocumentoVisor(documento)}
                          disabled={!documento.digitalizado}
                          aria-label={
                            documento.digitalizado
                              ? `Ver PDF de ${documento.titulo}`
                              : `Documento sin PDF: ${documento.titulo}`
                          }
                          title={documento.digitalizado ? 'Ver PDF' : 'Documento sin PDF'}
                        >
                          <IconoOjo size={15} />
                        </button>
                        <button type="button" className="btn btn-sm boton-secundario" onClick={() => setDocumentoEditando(documento.id)}>
                          Editar
                        </button>
                        <button type="button" className="btn btn-sm boton-secundario" onClick={() => abrirHistorial(documento)}>
                          <IconoHistorial size={13} /> Historial
                        </button>
                        {esAdmin && !documento.anulado && (
                          <>
                            <button type="button" className="btn btn-sm boton-secundario" onClick={() => setDocumentoReemplazo(documento)}>
                              {documento.digitalizado ? 'Reemplazar PDF' : 'Agregar PDF'}
                            </button>
                            <button type="button" className="btn btn-sm boton-peligro" onClick={() => anular(documento)}>
                              Anular
                            </button>
                          </>
                        )}
                        {esAdmin && documento.anulado && (
                          <button type="button" className="btn btn-sm boton-exito" onClick={() => restaurar(documento)}>
                            Restaurar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPaginas > 1 && !cargando && (
          <nav className="paginacion" aria-label="Paginación de documentos">
            <button type="button" className="btn btn-sm boton-pagina" disabled={pagina <= 1} onClick={() => setPagina((valor) => valor - 1)}>
              Anterior
            </button>
            {paginas.map((numero) => (
              <button
                key={numero}
                type="button"
                className={`btn btn-sm boton-pagina ${numero === pagina ? 'activo' : ''}`}
                onClick={() => setPagina(numero)}
              >
                {numero}
              </button>
            ))}
            <button type="button" className="btn btn-sm boton-pagina" disabled={pagina >= totalPaginas} onClick={() => setPagina((valor) => valor + 1)}>
              Siguiente
            </button>
          </nav>
        )}
      </section>

      {documentoEditando && (
        <EditarDocumentoModal
          id={documentoEditando}
          onClose={cerrarEditor}
          onSaved={refrescar}
        />
      )}
      {historial && (
        <HistorialModal
          titulo={historial.titulo}
          filas={historial.filas}
          idDocumento={historial.idDocumento}
          onClose={() => setHistorial(null)}
          onChanged={refrescar}
        />
      )}
      {idsMasiva && (
        <EdicionMasivaModal
          ids={idsMasiva}
          onClose={() => setIdsMasiva(null)}
          onSaved={(mensaje) => {
            setSeleccion([]);
            refrescar(mensaje);
          }}
        />
      )}
      {documentoReemplazo && (
        <ReemplazoModal
          documento={documentoReemplazo}
          onClose={() => setDocumentoReemplazo(null)}
          onSaved={refrescar}
        />
      )}
      {documentoVisor && (
        <ModalVisorDocumento
          documento={documentoVisor}
          onCerrar={() => setDocumentoVisor(null)}
        />
      )}
    </>
  );
}
