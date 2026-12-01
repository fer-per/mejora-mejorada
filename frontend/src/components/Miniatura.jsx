import { useEffect, useState } from 'react';
import { apiArchivo } from '../services/api.js';
import { IconoImagen } from './Iconos.jsx';

const cache = new Map();

export default function Miniatura({ url, titulo }) {
  const [origen, setOrigen] = useState(() => (url && cache.has(url) ? cache.get(url) : null));
  const [falla, setFalla] = useState(!url);

  useEffect(() => {
    if (!url) return undefined;
    if (cache.has(url)) {
      setOrigen(cache.get(url));
      return undefined;
    }

    let activo = true;
    apiArchivo(url)
      .then((blob) => {
        const objecto = URL.createObjectURL(blob);
        cache.set(url, objecto);
        if (activo) setOrigen(objecto);
      })
      .catch(() => {
        if (activo) setFalla(true);
      });

    return () => {
      activo = false;
    };
  }, [url]);

  if (falla || !origen) {
    return (
      <div
        className="rounded bg-secondary-subtle d-flex align-items-center justify-content-center text-secondary"
        style={{ width: '100%', height: '100%', minHeight: '7rem' }}
        aria-label={`Sin miniatura de ${titulo}`}
      >
        <IconoImagen size={32} />
      </div>
    );
  }

  return <img src={origen} alt={`Miniatura de ${titulo}`} className="w-100 h-100 object-fit-cover" />;
}
