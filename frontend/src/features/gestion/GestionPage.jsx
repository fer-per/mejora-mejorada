import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BarraNavegacion from '../../components/BarraNavegacion.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResumenGestion } from './hooks/useResumenGestion.js';
import { useEstadoPersistente } from '../../hooks/useEstadoPersistente.js';
import { SECCIONES } from './constants.js';
import DocumentosTab from './components/DocumentosTab.jsx';
import DuplicadosTab from './components/DuplicadosTab.jsx';
import GestionTabs from './components/GestionTabs.jsx';
import OperacionesTab from './components/OperacionesTab.jsx';

export default function GestionPage() {
  const { usuario } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const esAdmin = usuario?.role === 'admin';

  const [documentoInicial, setDocumentoInicial] = useState(null);
  const [seccionGuardada, setSeccion] = useEstadoPersistente('gestion.seccion', 'documentos');
  const [version, setVersion] = useState(0);
  const resumen = useResumenGestion(version);
  const seccion = SECCIONES.some((item) => item.id === seccionGuardada) ? seccionGuardada : 'documentos';

  useEffect(() => {
    if (seccion !== seccionGuardada) setSeccion('documentos');
  }, [seccion, seccionGuardada, setSeccion]);

  useEffect(() => {
    const id = searchParams.get('documento');
    if (!id) return;
    setSeccion('documentos');
    setDocumentoInicial(id);
    const siguientes = new URLSearchParams(searchParams);
    siguientes.delete('documento');
    setSearchParams(siguientes, { replace: true });
  }, [searchParams, setSearchParams, setSeccion]);

  return (
    <div className="app-fondo">
      <BarraNavegacion />

      <main className="contenedor-busqueda contenedor-ancho">
        <header className="encabezado-busqueda">
          <div>
            <p className="encabezado-etiqueta">Procesos técnicos archivísticos</p>
            <h1 className="encabezado-titulo">Gestión documental</h1>
            <p className="encabezado-descripcion">
              Edite metadatos e interesados, revise el historial con valores anteriores y posteriores, y detecte
              duplicados.
            </p>
          </div>
          <div className="resumen-datos">
            <div className="dato-resumen">
              <span className="dato-resumen-numero">{resumen?.documentos ?? '—'}</span>
              <span className="dato-resumen-etiqueta">Documentos activos</span>
            </div>
            <div className="dato-resumen">
              <span className="dato-resumen-numero">{resumen?.anulados ?? '—'}</span>
              <span className="dato-resumen-etiqueta">Anulados</span>
            </div>
            <div className="dato-resumen">
              <span className="dato-resumen-numero">{resumen?.cambios ?? '—'}</span>
              <span className="dato-resumen-etiqueta">Cambios registrados</span>
            </div>
          </div>
        </header>

        <GestionTabs seccion={seccion} onChange={setSeccion} />

        {seccion === 'documentos' && (
          <DocumentosTab
            esAdmin={esAdmin}
            documentoInicial={documentoInicial}
            onCerrarDocumento={() => setDocumentoInicial(null)}
            onCambio={() => setVersion((valor) => valor + 1)}
          />
        )}
        {seccion === 'operaciones' && (
          <OperacionesTab onCambio={() => setVersion((valor) => valor + 1)} />
        )}
        {seccion === 'duplicados' && <DuplicadosTab esAdmin={esAdmin} />}
      </main>
    </div>
  );
}
