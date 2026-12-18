import { IconoOjo } from './Iconos.jsx';

const CLASE_CONSERVACION = {
  Bueno: 'conservacion-bueno',
  Regular: 'conservacion-regular',
  Malo: 'conservacion-deteriorado',
};

export default function TarjetaDocumento({ documento, activo, onSeleccionar, onVer }) {
  return (
    <div className={`tarjeta-documento ${activo ? 'activo' : ''}`}>
      <button
        type="button"
        className="tarjeta-contenido"
        onClick={() => onSeleccionar(documento)}
        aria-pressed={activo}
      >
        <div className="tarjeta-cuerpo">
          <h3 className="tarjeta-titulo">{documento.titulo}</h3>
          <p className="tarjeta-meta">
            {documento.tipo} · {documento.fondo}
          </p>
          <p className="tarjeta-meta tarjeta-meta-secundaria">
            {documento.escribano ? `Escribano: ${documento.escribano}` : documento.serie}
            {documento.folios ? ` · f. ${documento.folios}` : ''}
          </p>
          <div className="tarjeta-etiquetas">
            {documento.conservacion && (
              <span className={`etiqueta ${CLASE_CONSERVACION[documento.conservacion] ?? ''}`}>
                {documento.conservacion}
              </span>
            )}
            <span className="etiqueta etiqueta-formato">{documento.formato}</span>
            {!documento.digitalizado && <span className="etiqueta etiqueta-alerta">Sin imagen</span>}
          </div>
        </div>
      </button>

      <button
        type="button"
        className="tarjeta-boton-ver"
        onClick={() => onVer?.(documento)}
        disabled={!documento.digitalizado}
        aria-label={
          documento.digitalizado
            ? `Ver documento ${documento.titulo}`
            : `Documento no digitalizado: ${documento.titulo}`
        }
        title={documento.digitalizado ? 'Ver documento' : 'Documento no digitalizado'}
      >
        <IconoOjo size={18} />
      </button>
    </div>
  );
}
