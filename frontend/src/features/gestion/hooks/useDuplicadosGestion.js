import { useCallback, useEffect, useState } from 'react';
import { listarDuplicados } from '../../../services/gestionApi.js';

export function useDuplicadosGestion() {
  const [duplicados, setDuplicados] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  const recargar = useCallback(() => setRecarga((valor) => valor + 1), []);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError('');
    listarDuplicados()
      .then((respuesta) => {
        if (activo) setDuplicados(respuesta);
      })
      .catch((errorApi) => {
        if (activo) setError(errorApi.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [recarga]);

  return { duplicados, cargando, error, recargar };
}
