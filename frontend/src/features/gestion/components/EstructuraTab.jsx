import { useEffect, useState } from 'react';
import { IconoBuscar } from '../../../components/Iconos.jsx';
import {
  fusionarEstructura,
  listarHistorialEntidad,
  previsualizarFusion,
} from '../../../services/gestionApi.js';
import {
  COLUMNAS_ESTRUCTURA,
  TIPOS_ESTRUCTURA,
  TIPOS_FUSION,
} from '../constants.js';
import { useAvisos } from '../hooks/useAvisos.js';
import { useEstadoPersistente } from '../../../hooks/useEstadoPersistente.js';
import { useEstructuraGestion } from '../hooks/useEstructuraGestion.js';
import { describirEntidad, resumenConteos, valorLegible } from '../utils.js';
import Avisos from './Avisos.jsx';
import EstructuraModal from './EstructuraModal.jsx';
import HistorialModal from './HistorialModal.jsx';
import SelectorEntidad from './SelectorEntidad.jsx';

const ETIQUETAS_FUSION = {
  fondos: 'Fondos',
  escribanos: 'Escribanos',
  protocolos: 'Protocolos',
  anios: 'Años',
  registros: 'Registros',
  interesados: 'Interesados',
};

function pesoEntidad(tipo, entidad) {
  if (!entidad) return 0;
  if (tipo === 'protocolos') {
    return Number(entidad.anios ?? 0) + Number(entidad.registros ?? 0);
  }
  if (tipo === 'escribanos') return Number(entidad.protocolos ?? 0);
  if (tipo === 'registros') return Number(entidad.titulos ?? 0);
  if (tipo === 'interesados') return Number(entidad.roles ?? 0);
  return 0;
}

function ListaConteos({ entidad }) {
  const conteos = resumenConteos(entidad);
  if (conteos.length === 0) {
    return <p className="small text-muted mb-0">Sin contenido asociado.</p>;
  }
  return (
    <ul className="small mb-0 ps-3">
      {conteos.map(({ clave, etiqueta, valor }) => (
        <li key={clave}>{valor} {etiqueta}</li>
      ))}
    </ul>
  );
}

export default function EstructuraTab({ esAdmin, onCambio, fusionInicial }) {
  const [tipo, setTipo] = useEstadoPersistente('gestion.estructura.tipo', 'titulos');
  const [entrada, setEntrada] = useEstadoPersistente('gestion.estructura.entrada', '');
  const [q, setQ] = useEstadoPersistente('gestion.estructura.q', '');
  const [modalEstructura, setModalEstructura] = useState(null);
  const [historial, setHistorial] = useState(null);
  const [fusionTipo, setFusionTipo] = useState('protocolos');
  const [fusionOrigen, setFusionOrigen] = useState('');
  const [fusionDestino, setFusionDestino] = useState('');
  const [fusionOrigenEtiqueta, setFusionOrigenEtiqueta] = useState('');
  const [fusionDestinoEtiqueta, setFusionDestinoEtiqueta] = useState('');
  const [fusionGrupo, setFusionGrupo] = useState([]);
  const [fusionGrupoDestino, setFusionGrupoDestino] = useState('');
  const [fusionPreview, setFusionPreview] = useState(null);
  const [fusionando, setFusionando] = useState(false);
  const avisos = useAvisos();

  const { estructura, cargando, error: errorCarga, recargar } = useEstructuraGestion({ tipo, q });

  useEffect(() => {
    if (!fusionInicial) return;
    const entidades = fusionInicial.entidades ?? [];
    const destino = entidades.length > 1
      ? entidades.reduce(
        (mejor, actual) => (
          pesoEntidad(fusionInicial.tipo, actual) > pesoEntidad(fusionInicial.tipo, mejor)
            ? actual
            : mejor
        ),
        entidades[0],
      )
      : null;
    const candidatos = destino
      ? entidades.filter((entidad) => entidad.id !== destino.id)
      : entidades;
    const origen = candidatos[0] ?? null;

    setFusionTipo(fusionInicial.tipo);
    if (TIPOS_ESTRUCTURA.some((item) => item.id === fusionInicial.tipo)) {
      setTipo(fusionInicial.tipo);
    }
    setFusionOrigen(origen ? String(origen.id) : '');
    setFusionDestino(destino ? String(destino.id) : '');
    setFusionOrigenEtiqueta(
      origen ? describirEntidad(fusionInicial.tipo, origen) : '',
    );
    setFusionDestinoEtiqueta(
      destino ? describirEntidad(fusionInicial.tipo, destino) : '',
    );
    setFusionGrupo(candidatos);
    setFusionGrupoDestino(destino ? String(destino.id) : '');
    setFusionPreview(null);
  }, [fusionInicial]);

  const refrescar = (mensaje) => {
    recargar();
    onCambio();
    if (mensaje) avisos.setExito(mensaje);
  };

  const buscar = (evento) => {
    evento.preventDefault();
    setQ(entrada.trim());
  };

  const abrirHistorial = async (item) => {
    avisos.limpiar();
    try {
      const respuesta = await listarHistorialEntidad(tipo, item.id, { porPagina: 100 });
      setHistorial({
        titulo: `Historial de ${tipo} #${item.id}`,
        filas: respuesta.resultados ?? [],
        idDocumento: null,
      });
    } catch (errorApi) {
      avisos.setError(errorApi.message);
    }
  };

  const previsualizar = async () => {
    const origen = Number(fusionOrigen);
    const destino = Number(fusionDestino);
    if (!origen || !destino) {
      avisos.setError('Seleccione el origen y el destino para ver el resumen de la fusión.');
      return;
    }
    if (origen === destino) {
      avisos.setError('El origen y el destino deben ser diferentes.');
      return;
    }
    avisos.limpiar();
    try {
      setFusionPreview(await previsualizarFusion(fusionTipo, { origen, destino }));
    } catch (errorApi) {
      setFusionPreview(null);
      avisos.setError(errorApi.message);
    }
  };

  const ejecutarFusion = async () => {
    if (!fusionPreview) return;
    const { origen, destino } = fusionPreview;
    const nombreOrigen = origen.etiqueta ?? `#${origen.id}`;
    const nombreDestino = destino.etiqueta ?? `#${destino.id}`;
    const mensaje = [
      `Se eliminará «${nombreOrigen}» (#${origen.id}) y todo su contenido pasará a «${nombreDestino}» (#${destino.id}).`,
      'La fusión quedará registrada y podrá deshacerse desde el Historial.',
      '',
      '¿Continuar con la fusión?',
    ].join('\n');
    if (!window.confirm(mensaje)) {
      return;
    }
    setFusionando(true);
    avisos.limpiar();
    try {
      await fusionarEstructura(fusionTipo, {
        origen: origen.id,
        destino: destino.id,
      });
      const claveOrigen = String(origen.id);
      const esFusionDeGrupo = fusionGrupo.some(
        (entidad) => String(entidad.id) === claveOrigen,
      ) && String(fusionGrupoDestino) === String(destino.id);
      const pendientes = esFusionDeGrupo
        ? fusionGrupo.filter((entidad) => String(entidad.id) !== claveOrigen)
        : [];

      setFusionPreview(null);
      if (pendientes.length > 0) {
        const siguiente = pendientes[0];
        setFusionGrupo(pendientes);
        setFusionOrigen(String(siguiente.id));
        setFusionOrigenEtiqueta(describirEntidad(fusionTipo, siguiente));
        setFusionDestino(String(destino.id));
        setFusionDestinoEtiqueta(nombreDestino);
        refrescar(
          `Se fusionó «${nombreOrigen}» en «${nombreDestino}». Quedan ${pendientes.length} registro(s) del grupo; se seleccionó el siguiente origen. Pulsa «Ver resumen» para continuar.`,
        );
      } else {
        setFusionGrupo([]);
        setFusionGrupoDestino('');
        setFusionOrigen('');
        setFusionDestino('');
        setFusionOrigenEtiqueta('');
        setFusionDestinoEtiqueta('');
        refrescar(`Se fusionó «${nombreOrigen}» en «${nombreDestino}». Puedes deshacerlo en Historial.`);
      }
    } catch (errorApi) {
      avisos.setError(errorApi.message);
    } finally {
      setFusionando(false);
    }
  };

  const columnas = COLUMNAS_ESTRUCTURA[tipo] ?? [];

  return (
    <>
      <Avisos error={avisos.error || errorCarga} exito={avisos.exito} />

      <section className="panel-busqueda">
        <form className="row g-3 align-items-end" onSubmit={buscar}>
          <div className="col-12 col-md-4">
            <label htmlFor="tipo-estructura" className="form-label filtro-label">Entidad</label>
            <select
              id="tipo-estructura"
              className="form-select filtro-control"
              value={tipo}
              onChange={(evento) => {
                setTipo(evento.target.value);
                setEntrada('');
                setQ('');
              }}
            >
              {TIPOS_ESTRUCTURA.map((item) => (
                <option key={item.id} value={item.id}>{item.etiqueta}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-5">
            <label htmlFor="q-estructura" className="form-label filtro-label">Buscar</label>
            <div className="buscador-input">
              <IconoBuscar size={17} />
              <input
                id="q-estructura"
                type="search"
                className="form-control"
                value={entrada}
                onChange={(evento) => setEntrada(evento.target.value)}
                placeholder="Nombre, número o año"
                maxLength={200}
              />
            </div>
          </div>
          <div className="col-12 col-md-3 d-flex gap-2 justify-content-md-end align-items-center">
            <span className="small text-muted me-auto">{estructura.total} registro(s)</span>
            <button type="submit" className="btn boton-buscar boton-compacto">Buscar</button>
          </div>
        </form>
      </section>

      {esAdmin && (
        <section className="panel-busqueda mt-3">
          <div className="seccion-formulario-cabecera">
            <h2 className="seccion-formulario-titulo">Fusionar registros duplicados</h2>
            <p className="seccion-formulario-ayuda">
              Une dos registros del mismo tipo. El <strong>origen</strong> se elimina y todo su
              contenido pasa al <strong>destino</strong>, que se conserva.
            </p>
          </div>

          <ol className="small text-muted ps-3 mb-2">
            <li>Elige qué vas a fusionar.</li>
            <li>Selecciona el origen (se elimina) y el destino (se conserva).</li>
            <li>Pulsa «Ver resumen» y revisa lo que se moverá.</li>
            <li>Confirma la fusión.</li>
          </ol>

          <details className="small mb-3">
            <summary className="text-muted">¿Qué se mueve en cada tipo?</summary>
            <ul className="mt-2 mb-0">
              <li><strong>Fondos:</strong> sus protocolos y escribanos pasan al fondo destino.</li>
              <li><strong>Escribanos:</strong> sus protocolos pasan al escribano destino.</li>
              <li><strong>Protocolos:</strong> se mueven sus años; si el año ya existe en el destino, se unen sus registros.</li>
              <li><strong>Años:</strong> se mueven sus registros; si el registro ya existe, se unen sus títulos.</li>
              <li><strong>Registros:</strong> sus títulos pasan al registro destino.</li>
              <li>
                <strong>Interesados:</strong> sus vínculos con títulos pasan al interesado destino y cada
                vínculo conserva su rol en ese documento (Interesado 1, 2 o 3). Si el destino ya estaba
                vinculado al mismo título, se conserva su rol y se descarta el del origen.
              </li>
            </ul>
            <p className="mt-2 mb-0 text-muted">
              No se eliminan documentos: solo se reubican. La operación queda en el Historial y puede revertirse.
            </p>
          </details>

          {fusionGrupo.length > 0 && (
            <div className="alert alert-secondary py-2 px-3 small" role="status">
              <strong>Grupo detectado:</strong> {fusionGrupo.length + 1} registro(s) duplicado(s).
              Se conservará «{fusionDestinoEtiqueta || `#${fusionDestino}`}» y se fusionarán los demás.
              {fusionGrupo.length > 1 && ` Quedan ${fusionGrupo.length} por fusionar.`}
            </div>
          )}

          <div className="row g-3 align-items-start">
            <div className="col-12 col-md-3">
              <label htmlFor="fusion-tipo" className="form-label filtro-label">1. ¿Qué fusionas?</label>
              <select
                id="fusion-tipo"
                className="form-select filtro-control"
                value={fusionTipo}
                onChange={(evento) => {
                  setFusionTipo(evento.target.value);
                  setFusionOrigen('');
                  setFusionDestino('');
                  setFusionOrigenEtiqueta('');
                  setFusionDestinoEtiqueta('');
                  setFusionGrupo([]);
                  setFusionGrupoDestino('');
                  setFusionPreview(null);
                }}
              >
                {TIPOS_FUSION.map((item) => (
                  <option key={item} value={item}>{ETIQUETAS_FUSION[item] ?? item}</option>
                ))}
              </select>
              <div className="form-text">
                Fondos, escribanos, protocolos, años, registros o interesados.
              </div>
            </div>
            <div className="col-12 col-md-4">
              <label htmlFor="fusion-origen" className="form-label filtro-label">
                2. Origen <span className="text-danger">(se elimina)</span>
              </label>
              <SelectorEntidad
                id="fusion-origen"
                tipo={fusionTipo}
                value={fusionOrigen}
                etiquetaInicial={fusionOrigenEtiqueta}
                onChange={(valor, etiqueta) => {
                  if (!fusionGrupo.some((entidad) => String(entidad.id) === valor)) {
                    setFusionGrupo([]);
                    setFusionGrupoDestino('');
                  }
                  setFusionOrigen(valor);
                  setFusionOrigenEtiqueta(etiqueta);
                  setFusionPreview(null);
                }}
              />
              <div className="form-text">
                Este registro desaparecerá después de mover su contenido.
              </div>
            </div>
            <div className="col-12 col-md-5">
              <label htmlFor="fusion-destino" className="form-label filtro-label">
                3. Destino <span className="text-success">(se conserva)</span>
              </label>
              <SelectorEntidad
                id="fusion-destino"
                tipo={fusionTipo}
                value={fusionDestino}
                etiquetaInicial={fusionDestinoEtiqueta}
                onChange={(valor, etiqueta) => {
                  if (valor !== fusionGrupoDestino) {
                    setFusionGrupo([]);
                    setFusionGrupoDestino('');
                  }
                  setFusionDestino(valor);
                  setFusionDestinoEtiqueta(etiqueta);
                  setFusionPreview(null);
                }}
              />
              <div className="form-text">
                Aquí se moverá todo lo que dependía del origen.
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-3">
            <p className="small text-muted mb-0">
              {fusionPreview
                ? 'Revisa el resumen y confirma si todo es correcto.'
                : 'Selecciona origen y destino, luego pulsa «Ver resumen».'}
            </p>
            <div className="d-flex gap-2">
              <button type="button" className="btn boton-secundario" onClick={previsualizar}>
                Ver resumen
              </button>
              <button
                type="button"
                className="btn boton-peligro"
                onClick={ejecutarFusion}
                disabled={!fusionPreview || fusionando}
              >
                {fusionando ? 'Fusionando...' : 'Fusionar y eliminar origen'}
              </button>
            </div>
          </div>

          {fusionPreview && (
            <div className="mt-3">
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <div className="border p-3 h-100">
                    <p className="small text-uppercase fw-semibold text-danger mb-1">
                      Origen · se elimina
                    </p>
                    <p className="fw-semibold mb-1">
                      {fusionPreview.origen.etiqueta ?? `#${fusionPreview.origen.id}`}
                    </p>
                    <p className="small text-muted mb-2">
                      Identificador #{fusionPreview.origen.id}
                    </p>
                    <ListaConteos entidad={fusionPreview.origen} />
                  </div>
                </div>
                <div className="col-12 col-md-6">
                  <div className="border p-3 h-100">
                    <p className="small text-uppercase fw-semibold text-success mb-1">
                      Destino · se conserva
                    </p>
                    <p className="fw-semibold mb-1">
                      {fusionPreview.destino.etiqueta ?? `#${fusionPreview.destino.id}`}
                    </p>
                    <p className="small text-muted mb-2">
                      Identificador #{fusionPreview.destino.id}
                    </p>
                    <ListaConteos entidad={fusionPreview.destino} />
                  </div>
                </div>
              </div>
              <div
                className={`alert ${fusionPreview.conflictos?.length > 0 ? 'alert-warning' : 'alert-info'} mt-3 mb-0 py-2 px-3 small`}
                role="alert"
              >
                <strong>
                  {fusionPreview.conflictos?.length > 0
                    ? 'Revisa antes de fusionar:'
                    : 'Sin conflictos detectados:'}
                </strong>
                {fusionPreview.conflictos?.length > 0 ? (
                  <ul className="mb-0 mt-1">
                    {fusionPreview.conflictos.map((conflicto) => (
                      <li key={conflicto}>{conflicto}</li>
                    ))}
                  </ul>
                ) : (
                  <span> Todo el contenido del origen se moverá directamente al destino.</span>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="panel-resultados mt-4">
        <div className="resultados-barra">
          <p className="resultados-titulo">Jerarquía archivística</p>
        </div>
        {cargando ? (
          <div className="estado-resultados">
            <div className="spinner-border text-secondary" role="status" />
            <p>Cargando estructura...</p>
          </div>
        ) : estructura.items.length === 0 ? (
          <div className="estado-resultados">
            <h3>Sin registros</h3>
            <p>No se encontraron entidades para el filtro seleccionado.</p>
          </div>
        ) : (
          <div className="tabla-usuarios-contenedor">
            <table className="table tabla-usuarios align-middle">
              <thead>
                <tr>
                  {columnas.map(([campo, etiqueta]) => <th key={campo} scope="col">{etiqueta}</th>)}
                  <th scope="col" className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {estructura.items.map((item) => (
                  <tr key={item.id}>
                    {columnas.map(([campo]) => <td key={campo}>{valorLegible(item[campo])}</td>)}
                    <td className="text-end">
                      <div className="acciones-usuario justify-content-end">
                        {esAdmin && tipo !== 'interesados' && (
                          <button type="button" className="btn btn-sm boton-secundario" onClick={() => setModalEstructura(item)}>
                            Editar
                          </button>
                        )}
                        <button type="button" className="btn btn-sm boton-secundario" onClick={() => abrirHistorial(item)}>
                          Historial
                        </button>
                        {esAdmin && TIPOS_FUSION.includes(tipo) && (
                          <button
                            type="button"
                            className="btn btn-sm boton-secundario"
                            onClick={() => {
                              const cambiaTipo = fusionTipo !== tipo;
                              setFusionTipo(tipo);
                              if (cambiaTipo) {
                                setFusionOrigen('');
                                setFusionOrigenEtiqueta('');
                              }
                              setFusionDestino(String(item.id));
                              setFusionDestinoEtiqueta(describirEntidad(tipo, item));
                              setFusionGrupo([]);
                              setFusionGrupoDestino('');
                              setFusionPreview(null);
                            }}
                          >
                            Usar como destino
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
      </section>

      {modalEstructura && (
        <EstructuraModal
          tipo={tipo}
          item={modalEstructura}
          onClose={() => setModalEstructura(null)}
          onSaved={refrescar}
        />
      )}
      {historial && (
        <HistorialModal
          titulo={historial.titulo}
          filas={historial.filas}
          idDocumento={null}
          onClose={() => setHistorial(null)}
          onChanged={refrescar}
        />
      )}
    </>
  );
}
