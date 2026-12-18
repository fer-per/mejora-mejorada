import { useEffect } from 'react';
import { IconoCerrar, IconoImagen } from './Iconos.jsx';
import VisorDocumento from './VisorDocumento.jsx';

export default function ModalVisorDocumento({ documento, onCerrar }) {
  useEffect(() => {
    const alPresionarTecla = (evento) => {
      if (evento.key === 'Escape' && !document.fullscreenElement) onCerrar();
    };
    const desbordamientoAnterior = document.body.style.overflow;

    window.addEventListener('keydown', alPresionarTecla);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', alPresionarTecla);
      document.body.style.overflow = desbordamientoAnterior;
    };
  }, [onCerrar]);

  return (
    <div className="modal-fondo" role="presentation" onMouseDown={onCerrar}>
      <div
        className="modal-panel modal-panel-visor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-visor-documento"
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <div className="modal-cabecera">
          <div>
            <p className="encabezado-etiqueta">{documento.idUnico ?? documento.codigo}</p>
            <h2 id="titulo-modal-visor-documento" className="modal-titulo">
              {documento.titulo}
            </h2>
          </div>
          <button type="button" className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar visor">
            <IconoCerrar />
          </button>
        </div>

        <div className="modal-visor-cuerpo">
          {documento.digitalizado ? (
            <VisorDocumento documento={documento} />
          ) : (
            <div className="modal-visor-no-digitalizado">
              <IconoImagen size={32} />
              <p>Documento no digitalizado. El registro solo está disponible en soporte físico.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
