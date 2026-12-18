import { useEffect, useMemo, useState } from 'react';
import {
  actualizarEstructura,
  fusionarEstructura,
  previsualizarFusion,
} from '../../../services/gestionApi.js';
import ModalBase from './ModalBase.jsx';

const CAMPOS_NOMBRE = {
  escribanos: { campo: 'nombre_completo', etiqueta: 'Nombre final del escribano' },
  interesados: { campo: 'nombre', etiqueta: 'Nombre final del interesado' },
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

function elegirDestino(tipo, entidades) {
  if (entidades.length === 0) return null;
  return entidades.reduce(
    (mejor, actual) => (
      pesoEntidad(tipo, actual) > pesoEntidad(tipo, mejor) ? actual : mejor
    ),
    entidades[0],
  );
}

function describirDetalles(categoria, entidad) {
  return categoria.detallesEntidad(entidad).join(' · ');
}

export default function EditarAgruparModal({
  categoria,
  grupo,
  onClose,
  onCompleted,
  onPartial,
}) {
  const entidades = useMemo(() => grupo.entidades ?? [], [grupo.entidades]);
  const tipo = categoria.id;
  const campoNombre = CAMPOS_NOMBRE[tipo] ?? null;
  const destinoInicial = useMemo(
    () => elegirDestino(tipo, entidades),
    [tipo, entidades],
  );
  const [destinoId, setDestinoId] = useState(() => destinoInicial?.id ?? null);
  const [nombreFinal, setNombreFinal] = useState(
    () => (campoNombre ? String(destinoInicial?.nombre ?? '') : ''),
  );
  const [nombreActual, setNombreActual] = useState(
    () => (campoNombre ? String(destinoInicial?.nombre ?? '').trim() : ''),
  );
  const [previews, setPreviews] = useState(null);
  const [cargandoPreview, setCargandoPreview] = useState(true);
  const [errorPreview, setErrorPreview] = useState('');
  const [intentoPreview, setIntentoPreview] = useState(0);
  const [fusionando, setFusionando] = useState(false);
  const [fase, setFase] = useState('');
  const [hechos, setHechos] = useState(0);
  const [error, setError] = useState('');

  const destino = entidades.find((entidad) => entidad.id === destinoId) ?? null;
  const origenes = useMemo(
    () => entidades.filter((entidad) => entidad.id !== destinoId),
    [entidades, destinoId],
  );
  const origenIds = useMemo(
    () => origenes.map((entidad) => entidad.id),
    [origenes],
  );
  const nombresExistentes = useMemo(
    () => [
      ...new Set(
        entidades
          .map((entidad) => String(entidad.nombre ?? '').trim())
          .filter(Boolean),
      ),
    ],
    [entidades],
  );
  const nombreLimpio = nombreFinal.trim();
  const nombreValido = !campoNombre || nombreLimpio.length > 0;
  const requiereRenombre = Boolean(
    campoNombre && destino && nombreLimpio && nombreLimpio !== nombreActual,
  );
  const puedeConfirmar = Boolean(
    destino
    && origenes.length > 0
    && nombreValido
    && previews
    && !cargandoPreview
    && !errorPreview
    && !fusionando,
  );

  useEffect(() => {
    let activo = true;
    if (!destinoId || origenIds.length === 0) {
      setPreviews([]);
      setCargandoPreview(false);
      setErrorPreview('');
      return undefined;
    }

    setCargandoPreview(true);
    setErrorPreview('');
    setPreviews(null);
    Promise.all(
      origenIds.map((id) => previsualizarFusion(tipo, { origen: id, destino: destinoId })),
    )
      .then((respuestas) => {
        if (activo) setPreviews(respuestas);
      })
      .catch((errorApi) => {
        if (activo) {
          setPreviews(null);
          setErrorPreview(errorApi?.message || 'No se pudo revisar el grupo de duplicados.');
        }
      })
      .finally(() => {
        if (activo) setCargandoPreview(false);
      });

    return () => {
      activo = false;
    };
  }, [tipo, destinoId, origenIds, intentoPreview]);

  const cambiarDestino = (evento) => {
    const entidad = entidades.find(
      (item) => String(item.id) === evento.target.value,
    ) ?? null;
    if (!entidad) return;
    setDestinoId(entidad.id);
    if (campoNombre) {
      const nombre = String(entidad.nombre ?? '');
      setNombreFinal(nombre);
      setNombreActual(nombre.trim());
    }
    setError('');
    setHechos(0);
  };

  const confirmar = async () => {
    if (!puedeConfirmar || !destino) return;
    const total = origenes.length;
    const etiquetaDestino = campoNombre
      ? nombreLimpio
      : `la ficha #${destino.id}`;
    const lineas = [
      `Se ${total === 1 ? 'fusionará 1 ficha' : `fusionarán ${total} fichas`} en «${etiquetaDestino}» (#${destino.id}).`,
      'Las fichas fusionadas se eliminarán y todo su contenido pasará a la ficha conservada.',
      requiereRenombre
        ? `También se cambiará el nombre de la ficha conservada a «${nombreLimpio}».`
        : '',
      'La operación quedará registrada en Historial y podrá deshacerse.',
      '',
      '¿Continuar?',
    ].filter(Boolean);
    if (!window.confirm(lineas.join('\n'))) return;

    setFusionando(true);
    setError('');
    setHechos(0);
    let agrupadas = 0;

    try {
      if (requiereRenombre) {
        setFase('renombrando');
        await actualizarEstructura(tipo, destino.id, {
          [campoNombre.campo]: nombreLimpio,
        });
        setNombreActual(nombreLimpio);
      }

      setFase('agrupando');
      for (const origen of origenes) {
        await fusionarEstructura(tipo, { origen: origen.id, destino: destino.id });
        agrupadas += 1;
        setHechos(agrupadas);
      }

      setFusionando(false);
      setFase('');
      const resultado = campoNombre
        ? `Se agruparon ${total} ${total === 1 ? 'ficha' : 'fichas'} en «${nombreLimpio}» (#${destino.id}).`
        : `Se agruparon ${total} ${total === 1 ? 'ficha' : 'fichas'} en la ficha #${destino.id}.`;
      onCompleted(`${resultado} La operación quedó registrada en Historial.`);
    } catch (errorApi) {
      const detalle = errorApi?.message || 'No se pudo completar la agrupación.';
      setFusionando(false);
      setFase('');
      if (agrupadas > 0) {
        onPartial(
          `Se agruparon ${agrupadas} de ${total} ${total === 1 ? 'ficha' : 'fichas'}, pero la operación se detuvo: ${detalle} Actualice la lista para revisar el estado.`,
        );
      } else {
        setError(detalle);
      }
    }
  };

  const etiquetaConservada = destino
    ? (campoNombre ? (nombreLimpio || 'Sin nombre') : categoria.nombreEntidad(destino))
    : '';
  const textoTrabajando = fase === 'renombrando'
    ? 'Actualizando el nombre final...'
    : `Agrupando fichas... ${hechos} de ${origenes.length} completadas.`;

  return (
    <ModalBase
      titulo="Editar y agrupar en una sola ficha"
      etiqueta={categoria.etiqueta}
      ancho="620px"
      onCerrar={() => !fusionando && onClose()}
    >
      <p className="duplicados-unificar-intro">
        Elija la ficha que se conservará. Las demás se fusionarán en ella.
      </p>

      {error && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {error}
        </div>
      )}

      <div className="duplicados-unificar-bloque">
        <label htmlFor="duplicados-destino" className="form-label filtro-label">
          1. Ficha que se conserva
        </label>
        <select
          id="duplicados-destino"
          className="form-select"
          value={destinoId ?? ''}
          onChange={cambiarDestino}
          disabled={fusionando}
        >
          {entidades.map((entidad) => {
            const detalles = describirDetalles(categoria, entidad);
            return (
              <option key={entidad.id} value={entidad.id}>
                {categoria.nombreEntidad(entidad)} (ID #{entidad.id})
                {detalles ? ` · ${detalles}` : ''}
              </option>
            );
          })}
        </select>
      </div>

      {campoNombre && (
        <div className="duplicados-unificar-bloque">
          <label htmlFor="duplicados-nombre-final" className="form-label filtro-label">
            2. {campoNombre.etiqueta}
          </label>
          <input
            id="duplicados-nombre-final"
            type="text"
            className="form-control"
            list="duplicados-nombres-existentes"
            autoComplete="off"
            value={nombreFinal}
            maxLength={200}
            onChange={(evento) => {
              setNombreFinal(evento.target.value);
              setError('');
            }}
            disabled={fusionando}
            aria-invalid={!nombreValido}
            aria-describedby="duplicados-nombre-ayuda"
          />
          <datalist id="duplicados-nombres-existentes">
            {nombresExistentes.map((nombre) => (
              <option key={nombre} value={nombre} />
            ))}
          </datalist>
          <div id="duplicados-nombre-ayuda" className="form-text">
            {nombreValido
              ? 'Escriba el nombre que desee o seleccione uno existente.'
              : 'Escriba el nombre final que tendrá la ficha conservada.'}
          </div>
        </div>
      )}

      <section className="duplicados-unificar-resumen-caja" aria-live="polite">
        {!destino || origenes.length === 0 ? (
          <p className="duplicados-unificar-resumen-linea">
            Este grupo no tiene suficientes fichas para agrupar.
          </p>
        ) : (
          <>
            <p className="duplicados-unificar-resumen-linea">
              Se conservará <strong>{etiquetaConservada}</strong> (ID #{destino.id}) y se
              fusionarán {origenes.length} {origenes.length === 1 ? 'ficha' : 'fichas'} en ella.
            </p>

            {errorPreview ? (
              <div className="duplicados-unificar-error" role="alert">
                <span>{errorPreview}</span>
                <button
                  type="button"
                  className="btn btn-sm boton-secundario"
                  onClick={() => setIntentoPreview((valor) => valor + 1)}
                  disabled={fusionando}
                >
                  Reintentar
                </button>
              </div>
            ) : cargandoPreview ? (
              <div className="duplicados-unificar-cargando" role="status">
                <div className="spinner-border spinner-border-sm text-secondary" role="status" />
                <span>Revisando contenido...</span>
              </div>
            ) : (
              <details className="duplicados-unificar-detalle">
                <summary>Ver detalle antes de agrupar</summary>
                <div className="duplicados-unificar-detalle-cuerpo">
                  <ul className="duplicados-unificar-lista">
                    {(previews ?? []).map((preview) => {
                      const nombreOrigen = preview.origen.etiqueta ?? `#${preview.origen.id}`;
                      return (
                        <li key={preview.origen.id} className="duplicados-unificar-preview-item">
                          <div className="duplicados-unificar-preview-cabecera">
                            <span>
                              <strong>{nombreOrigen}</strong> (#{preview.origen.id})
                            </span>
                            <span className="duplicados-unificar-flecha" aria-hidden="true">→</span>
                            <span>{etiquetaConservada} (#{destino.id})</span>
                          </div>
                          {preview.conflictos?.length > 0 ? (
                            <ul className="duplicados-unificar-conflictos">
                              {preview.conflictos.map((conflicto) => (
                                <li key={conflicto}>{conflicto}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="duplicados-unificar-preview-ok">Sin conflictos.</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="duplicados-unificar-nota">
                    No se eliminan documentos: se reubican en la ficha conservada. La operación
                    queda en Historial y puede revertirse.
                  </p>
                </div>
              </details>
            )}
          </>
        )}
      </section>

      {fusionando && (
        <p className="duplicados-unificar-progreso" role="status" aria-live="polite">
          {textoTrabajando}
        </p>
      )}

      <div className="modal-acciones">
        <button
          type="button"
          className="btn boton-secundario"
          onClick={onClose}
          disabled={fusionando}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn boton-peligro"
          onClick={confirmar}
          disabled={!puedeConfirmar}
        >
          {fusionando
            ? textoTrabajando
            : campoNombre
              ? 'Guardar y agrupar'
              : 'Agrupar en una ficha'}
        </button>
      </div>
    </ModalBase>
  );
}
