import { useEffect, useRef, useState } from 'react';
import { listarEstructura } from '../../../services/gestionApi.js';
import { describirEntidad } from '../utils.js';

export default function SelectorEntidad({ id, tipo, value, etiquetaInicial = '', onChange }) {
  const [busqueda, setBusqueda] = useState('');
  const [opciones, setOpciones] = useState([]);
  const [cargando, setCargando] = useState(false);
  const ultimaPeticion = useRef(0);

  useEffect(() => {
    setBusqueda('');
    setOpciones([]);
  }, [tipo]);

  useEffect(() => {
    let cancelado = false;
    const numero = ultimaPeticion.current + 1;
    ultimaPeticion.current = numero;
    setCargando(true);

    const temporizador = setTimeout(async () => {
      try {
        const datos = await listarEstructura(tipo, { q: busqueda.trim(), porPagina: 50 });
        if (!cancelado && numero === ultimaPeticion.current) {
          setOpciones(datos.items ?? []);
        }
      } catch {
        if (!cancelado && numero === ultimaPeticion.current) setOpciones([]);
      } finally {
        if (!cancelado && numero === ultimaPeticion.current) setCargando(false);
      }
    }, 250);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [tipo, busqueda]);

  const opcionesConValor = (() => {
    const lista = [...opciones];
    if (value && !lista.some((item) => String(item.id) === String(value))) {
      lista.unshift({ id: value, etiqueta: etiquetaInicial || `#${value}` });
    }
    return lista;
  })();

  return (
    <div>
      <input
        type="search"
        className="form-control mb-1"
        value={busqueda}
        onChange={(evento) => setBusqueda(evento.target.value)}
        placeholder="Buscar por nombre, número o año"
        maxLength={200}
        aria-label="Buscar entidad"
      />
      <select
        id={id}
        className="form-select"
        value={value == null ? '' : String(value)}
        onChange={(evento) => {
          const elegido = opcionesConValor.find(
            (item) => String(item.id) === evento.target.value,
          );
          const etiqueta = elegido ? describirEntidad(tipo, elegido) : '';
          onChange(evento.target.value, etiqueta);
        }}
      >
        <option value="">{cargando ? 'Buscando…' : 'Seleccione una entidad'}</option>
        {opcionesConValor.map((item) => (
          <option key={item.id} value={item.id}>
            {describirEntidad(tipo, item)}
          </option>
        ))}
      </select>
      {value && etiquetaInicial && (
        <div className="form-text d-flex flex-wrap gap-2 align-items-center">
          <span>Seleccionado: <strong>{etiquetaInicial}</strong></span>
          <button
            type="button"
            className="btn btn-link btn-sm p-0"
            onClick={() => onChange('', '')}
          >
            Quitar
          </button>
        </div>
      )}
      {!cargando && opciones.length === 0 && busqueda.trim() !== '' && (
        <div className="form-text text-muted">Sin coincidencias. Prueba con otro término.</div>
      )}
    </div>
  );
}
