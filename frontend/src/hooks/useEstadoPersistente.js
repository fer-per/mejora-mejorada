import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  crearClaveEstado,
  escribirEstadoPersistente,
  leerEstadoPersistente,
} from '../utils/estadoPersistente.js';

export function useEstadoPersistente(clave, valorInicial, { persistir = true } = {}) {
  const { usuario } = useAuth();
  const claveUsuario = crearClaveEstado(usuario?.id ?? usuario?.nombreUsuario, clave);
  const [valor, setValor] = useState(() => leerEstadoPersistente(claveUsuario, valorInicial, persistir));

  useEffect(() => {
    escribirEstadoPersistente(claveUsuario, valor, persistir);
  }, [claveUsuario, valor, persistir]);

  return [valor, setValor];
}
