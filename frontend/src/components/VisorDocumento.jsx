import { useCallback, useEffect, useRef, useState } from 'react';
import workerPdfUrl from 'virtual:worker-pdf-url';
import { useAuth } from '../context/AuthContext.jsx';
import { IconoDescargar, IconoPantallaCompleta } from './Iconos.jsx';
import { apiArchivo } from '../services/api.js';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 3;
const ZOOM_PASO = 0.25;

let cargadorUtif = null;
let cargadorPdf = null;

function cargarUtif() {
  if (!cargadorUtif) {
    cargadorUtif = import('utif2').then((modulo) => modulo.default ?? modulo);
  }
  return cargadorUtif;
}

function cargarPdf() {
  if (!cargadorPdf) {
    cargadorPdf = import('pdfjs-dist').then((modulo) => {
      modulo.GlobalWorkerOptions.workerSrc = workerPdfUrl;
      return modulo;
    });
  }
  return cargadorPdf;
}

function nombreDescarga(documento) {
  const base = (documento.titulo ?? 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const extension = documento.formato === 'TIFF' ? 'tif' : 'pdf';
  return `${base || 'documento'}.${extension}`;
}

function limitarZoom(valor) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(valor * 100) / 100));
}

function calcularEscala(info, ajustarAncho, anchoContenedor, escala) {
  if (ajustarAncho && anchoContenedor > 0) {
    return Math.max(ZOOM_MIN, anchoContenedor / info.ancho);
  }
  return escala;
}

function HojaPdf({
  pdf,
  info,
  activa,
  escala,
  ajustarAncho,
  anchoContenedor,
  onError,
  registrarHoja,
}) {
  const canvasRef = useRef(null);
  const tareaRef = useRef(null);
  const [renderizando, setRenderizando] = useState(false);
  const escalaEfectiva = calcularEscala(info, ajustarAncho, anchoContenedor, escala);
  const anchoCss = Math.max(1, Math.floor(info.ancho * escalaEfectiva));
  const altoCss = Math.max(1, Math.floor(info.alto * escalaEfectiva));

  const asignarNodo = useCallback(
    (nodo) => {
      registrarHoja(info.numero, nodo);
    },
    [info.numero, registrarHoja],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    tareaRef.current?.cancel();
    tareaRef.current = null;

    if (!activa) {
      if (canvas.width !== 1 || canvas.height !== 1) {
        canvas.width = 1;
        canvas.height = 1;
      }
      setRenderizando(false);
      return undefined;
    }

    let cancelado = false;
    let tarea = null;

    const renderizar = async () => {
      setRenderizando(true);
      try {
        const pagina = await pdf.getPage(info.numero);
        if (cancelado) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pagina.getViewport({ scale: escalaEfectiva * dpr });
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        tarea = pagina.render({ canvas, viewport });
        tareaRef.current = tarea;
        await tarea.promise;
        if (!cancelado) setRenderizando(false);
      } catch (error) {
        if (cancelado || error?.name === 'RenderingCancelledException') return;
        setRenderizando(false);
        onError(error);
      }
    };

    renderizar();

    return () => {
      cancelado = true;
      tarea?.cancel();
      if (tareaRef.current === tarea) tareaRef.current = null;
    };
  }, [activa, escalaEfectiva, pdf, info.numero, onError]);

  return (
    <div
      className="visor-hoja"
      data-pagina={info.numero}
      ref={asignarNodo}
      style={{ width: `${anchoCss}px` }}
    >
      <canvas
        ref={canvasRef}
        className="visor-lienzo"
        style={{ width: `${anchoCss}px`, height: `${altoCss}px` }}
        aria-label={`Hoja ${info.numero} de ${pdf.numPages} del documento`}
      />
      <span className="visor-numero-hoja" aria-hidden="true">Hoja {info.numero}</span>
      {renderizando && (
        <div className="visor-renderizando" role="status">
          <span className="spinner-border spinner-border-sm" />
          <span>Renderizando hoja...</span>
        </div>
      )}
    </div>
  );
}

export default function VisorDocumento({ documento }) {
  const esTiff = documento.formato === 'TIFF';
  const { usuario } = useAuth();
  const esAdmin = usuario?.role === 'admin';
  const lienzoRef = useRef(null);
  const contenedorRef = useRef(null);
  const escenaRef = useRef(null);
  const raizRef = useRef(null);
  const arrastreRef = useRef(null);
  const utifRef = useRef(null);
  const pdfRef = useRef(null);
  const ifdsRef = useRef([]);
  const hojasRef = useRef(new Map());
  const [fase, setFase] = useState('cargando');
  const [mensajeError, setMensajeError] = useState(null);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [paginaActual, setPaginaActual] = useState(1);
  const [paginasPdf, setPaginasPdf] = useState([]);
  const [paginasActivas, setPaginasActivas] = useState([]);
  const [escala, setEscala] = useState(1);
  const [ajustarAncho, setAjustarAncho] = useState(true);
  const [anchoContenedor, setAnchoContenedor] = useState(0);
  const [urlDescarga, setUrlDescarga] = useState(null);
  const [esPantallaCompleta, setEsPantallaCompleta] = useState(false);
  const [modoLectura, setModoLectura] = useState('hoja');
  const [arrastrando, setArrastrando] = useState(false);
  const modoPantallaCompleta = esPantallaCompleta && !esTiff;
  const esModoLibro = modoPantallaCompleta && modoLectura === 'libro';

  const registrarHoja = useCallback((numero, nodo) => {
    if (nodo) hojasRef.current.set(numero, nodo);
    else hojasRef.current.delete(numero);
  }, []);

  const manejarErrorHoja = useCallback((error) => {
    setMensajeError(error?.message ?? 'No fue posible renderizar una hoja del documento.');
    setFase('error');
  }, []);

  useEffect(() => {
    let cancelado = false;
    let url = null;
    let tareaPdf = null;

    const cargar = async () => {
      setFase('cargando');
      setMensajeError(null);
      setTotalPaginas(0);
      setPaginaActual(1);
      setPaginasPdf([]);
      setPaginasActivas([]);
      setEscala(1);
      setAjustarAncho(true);
      setUrlDescarga(null);
      setArrastrando(false);
      arrastreRef.current = null;
      pdfRef.current = null;
      utifRef.current = null;
      ifdsRef.current = [];
      hojasRef.current.clear();

      const blob = await apiArchivo(`/api/documentos/${documento.id}/archivo`);
      if (cancelado) return;
      const buffer = await blob.arrayBuffer();
      if (cancelado) return;

      if (esTiff) {
        const UTIF = await cargarUtif();
        if (cancelado) return;
        const ifds = UTIF.decode(buffer);
        ifds.forEach((ifd) => UTIF.decodeImage(buffer, ifd));
        if (cancelado) return;
        if (ifds.length === 0) throw new Error('El archivo TIFF no contiene páginas válidas.');
        utifRef.current = UTIF;
        ifdsRef.current = ifds;
        setTotalPaginas(ifds.length);
      } else {
        const pdfjs = await cargarPdf();
        if (cancelado) return;
        tareaPdf = pdfjs.getDocument({ data: new Uint8Array(buffer) });
        const pdf = await tareaPdf.promise;
        if (cancelado) {
          tareaPdf.destroy();
          tareaPdf = null;
          return;
        }
        if (!pdf.numPages) throw new Error('El archivo PDF no contiene páginas válidas.');
        pdfRef.current = pdf;
        const paginas = await Promise.all(
          Array.from({ length: pdf.numPages }, async (_, indice) => {
            const pagina = await pdf.getPage(indice + 1);
            const viewport = pagina.getViewport({ scale: 1 });
            return {
              numero: indice + 1,
              ancho: viewport.width,
              alto: viewport.height,
              unidad: 'pt',
            };
          }),
        );
        if (cancelado) return;
        setTotalPaginas(pdf.numPages);
        setPaginasPdf(paginas);
        setPaginasActivas(paginas.slice(0, 2).map((pagina) => pagina.numero));
      }

      if (esAdmin) {
        url = URL.createObjectURL(blob);
        setUrlDescarga(url);
      }
      setPaginaActual(1);
      setFase('listo');
    };

    cargar().catch((error) => {
      if (cancelado) return;
      setMensajeError(error.message ?? 'No fue posible cargar el documento.');
      setFase('error');
    });

    return () => {
      cancelado = true;
      if (url) URL.revokeObjectURL(url);
      if (tareaPdf) tareaPdf.destroy();
      pdfRef.current = null;
      ifdsRef.current = [];
      utifRef.current = null;
      hojasRef.current.clear();
    };
  }, [documento.id, esTiff, esAdmin]);

  useEffect(() => {
    const alCambiarPantallaCompleta = () => {
      setEsPantallaCompleta(Boolean(raizRef.current && document.fullscreenElement === raizRef.current));
    };
    document.addEventListener('fullscreenchange', alCambiarPantallaCompleta);
    return () => {
      document.removeEventListener('fullscreenchange', alCambiarPantallaCompleta);
      if (raizRef.current && document.fullscreenElement === raizRef.current) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (fase !== 'listo') return undefined;
    const contenedor = contenedorRef.current;
    if (!contenedor) return undefined;

    const actualizarAncho = () => setAnchoContenedor(contenedor.clientWidth);
    actualizarAncho();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', actualizarAncho);
      return () => window.removeEventListener('resize', actualizarAncho);
    }

    const observador = new ResizeObserver(actualizarAncho);
    observador.observe(contenedor);
    return () => observador.disconnect();
  }, [fase]);

  useEffect(() => {
    if (fase !== 'listo' || esTiff || paginasPdf.length === 0) {
      return undefined;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setPaginasActivas(paginasPdf.map((pagina) => pagina.numero));
      return undefined;
    }

    const escena = escenaRef.current;
    if (!escena) return undefined;

    const visibles = new Set();
    const observador = new IntersectionObserver(
      (entradas) => {
        let cambio = false;
        entradas.forEach((entrada) => {
          const numero = Number(entrada.target.dataset.pagina);
          if (!Number.isFinite(numero)) return;
          if (entrada.isIntersecting) {
            if (!visibles.has(numero)) {
              visibles.add(numero);
              cambio = true;
            }
          } else if (visibles.delete(numero)) {
            cambio = true;
          }
        });
        if (cambio) setPaginasActivas([...visibles].sort((a, b) => a - b));
      },
      { root: escena, rootMargin: '100% 0px', threshold: 0.01 },
    );

    hojasRef.current.forEach((nodo) => observador.observe(nodo));
    return () => observador.disconnect();
  }, [fase, esTiff, paginasPdf, esModoLibro, modoPantallaCompleta]);

  useEffect(() => {
    if (fase !== 'listo' || esTiff || paginasPdf.length === 0) {
      return undefined;
    }
    const escena = escenaRef.current;
    if (!escena) return undefined;

    let cuadro = null;

    const calcularPagina = () => {
      cuadro = null;
      const rectEscena = escena.getBoundingClientRect();
      const linea = rectEscena.top + Math.min(rectEscena.height * 0.4, 240);
      let actual = 1;
      let menorDistancia = Number.POSITIVE_INFINITY;

      hojasRef.current.forEach((nodo, numero) => {
        const rect = nodo.getBoundingClientRect();
        if (rect.top <= linea && rect.bottom >= linea) {
          actual = numero;
          menorDistancia = -1;
        } else if (menorDistancia >= 0) {
          const distancia = Math.min(Math.abs(rect.top - linea), Math.abs(rect.bottom - linea));
          if (distancia < menorDistancia) {
            menorDistancia = distancia;
            actual = numero;
          }
        }
      });

      if (esModoLibro) {
        actual = Math.floor((actual - 1) / 2) * 2 + 1;
      }
      setPaginaActual((previa) => (previa === actual ? previa : actual));
    };

    const alDesplazar = () => {
      if (cuadro !== null) return;
      cuadro = window.requestAnimationFrame(calcularPagina);
    };

    escena.addEventListener('scroll', alDesplazar, { passive: true });
    cuadro = window.requestAnimationFrame(calcularPagina);

    return () => {
      escena.removeEventListener('scroll', alDesplazar);
      if (cuadro !== null) window.cancelAnimationFrame(cuadro);
    };
  }, [fase, esTiff, paginasPdf, escala, ajustarAncho, anchoContenedor, modoPantallaCompleta, esModoLibro]);

  useEffect(() => {
    if (fase !== 'listo' || !esTiff) return undefined;
    const UTIF = utifRef.current;
    const ifd = ifdsRef.current[paginaActual - 1];
    const canvas = lienzoRef.current;
    if (!UTIF || !ifd || !canvas || !ifd.width || !ifd.height) return undefined;

    const escalaEfectiva = calcularEscala(
      { ancho: ifd.width, alto: ifd.height },
      ajustarAncho,
      anchoContenedor,
      escala,
    );

    canvas.width = ifd.width;
    canvas.height = ifd.height;
    canvas.style.width = `${Math.max(1, Math.floor(ifd.width * escalaEfectiva))}px`;
    canvas.style.height = `${Math.max(1, Math.floor(ifd.height * escalaEfectiva))}px`;
    const contexto = canvas.getContext('2d');
    const rgba = UTIF.toRGBA8(ifd);
    contexto.putImageData(
      new ImageData(new Uint8ClampedArray(rgba), ifd.width, ifd.height),
      0,
      0,
    );
    return undefined;
  }, [fase, esTiff, paginaActual, escala, ajustarAncho, anchoContenedor]);

  const ifdActual = esTiff ? ifdsRef.current[paginaActual - 1] : null;
  const infoPagina = esTiff
    ? ifdActual?.width && ifdActual?.height
      ? { ancho: ifdActual.width, alto: ifdActual.height, unidad: 'px' }
      : null
    : paginasPdf[paginaActual - 1] ?? null;
  const inicioLibro = Math.floor((paginaActual - 1) / 2) * 2 + 1;
  const finLibro = Math.min(totalPaginas, inicioLibro + 1);
  const anchoPaginaVisible = esModoLibro
    ? Math.max(160, (anchoContenedor - 18) / 2)
    : anchoContenedor;
  const escalaVisible = infoPagina
    ? calcularEscala(infoPagina, ajustarAncho, anchoPaginaVisible, escala)
    : escala;
  const formatoVisible = documento.formato || (esTiff ? 'TIFF' : 'PDF');
  const puedeReducirZoom = escalaVisible > ZOOM_MIN + 0.005;
  const puedeAmpliarZoom = escalaVisible < ZOOM_MAX - 0.005;
  const activas = new Set(paginasActivas);
  const spreadsPdf = [];
  if (esModoLibro) {
    for (let indice = 0; indice < paginasPdf.length; indice += 2) {
      const paginas = paginasPdf.slice(indice, indice + 2);
      spreadsPdf.push({ inicio: paginas[0]?.numero ?? indice + 1, paginas });
    }
  }

  const cambiarZoom = (incremento) => {
    setAjustarAncho(false);
    setEscala(limitarZoom(escalaVisible + incremento));
  };

  const irAPagina = (destino) => {
    const pagina = Math.min(totalPaginas, Math.max(1, destino));
    if (pagina === paginaActual) return;

    if (!esTiff) {
      const escena = escenaRef.current;
      const nodo = hojasRef.current.get(pagina);
      if (escena && nodo) {
        const rectEscena = escena.getBoundingClientRect();
        const rectNodo = nodo.getBoundingClientRect();
        const destinoTop = escena.scrollTop + (rectNodo.top - rectEscena.top) - 12;
        escena.scrollTo({ top: Math.max(0, destinoTop), behavior: 'smooth' });
        setPaginaActual(pagina);
        return;
      }
    }

    setPaginaActual(pagina);
    if (escenaRef.current) {
      escenaRef.current.scrollTop = 0;
      escenaRef.current.scrollLeft = 0;
    }
  };

  const irAnterior = () => {
    if (esModoLibro) irAPagina(Math.max(1, inicioLibro - 2));
    else irAPagina(paginaActual - 1);
  };

  const irSiguiente = () => {
    if (esModoLibro) irAPagina(Math.min(totalPaginas, inicioLibro + 2));
    else irAPagina(paginaActual + 1);
  };

  const puedeIrAnterior = esModoLibro ? inicioLibro > 1 : paginaActual > 1;
  const puedeIrSiguiente = esModoLibro
    ? inicioLibro + 2 <= totalPaginas
    : paginaActual < totalPaginas;

  const alternarPantallaCompleta = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* el navegador no permite salir de pantalla completa */
      }
      return;
    }
    const raiz = raizRef.current;
    if (!raiz?.requestFullscreen) return;
    try {
      await raiz.requestFullscreen();
    } catch {
      /* el navegador no permite pantalla completa */
    }
  };

  const iniciarArrastre = (evento) => {
    if (evento.button !== 0) return;
    const escena = escenaRef.current;
    if (!escena) return;
    arrastreRef.current = {
      pointerId: evento.pointerId,
      x: evento.clientX,
      y: evento.clientY,
      scrollLeft: escena.scrollLeft,
      scrollTop: escena.scrollTop,
    };
    setArrastrando(true);
    if (evento.currentTarget.setPointerCapture) {
      evento.currentTarget.setPointerCapture(evento.pointerId);
    }
    evento.preventDefault();
  };

  const moverArrastre = (evento) => {
    const datos = arrastreRef.current;
    const escena = escenaRef.current;
    if (!datos || !escena || datos.pointerId !== evento.pointerId) return;
    escena.scrollLeft = datos.scrollLeft - (evento.clientX - datos.x);
    escena.scrollTop = datos.scrollTop - (evento.clientY - datos.y);
  };

  const terminarArrastre = (evento) => {
    const datos = arrastreRef.current;
    if (!datos) return;
    if (evento && evento.pointerId !== undefined && datos.pointerId !== evento.pointerId) return;
    const escena = escenaRef.current;
    if (escena?.hasPointerCapture?.(datos.pointerId)) {
      escena.releasePointerCapture(datos.pointerId);
    }
    arrastreRef.current = null;
    setArrastrando(false);
  };

  if (fase === 'cargando') {
    return (
      <div className="visor-estado" role="status">
        <span className="spinner-border spinner-border-sm" />
        <span>Cargando documento...</span>
      </div>
    );
  }

  if (fase === 'error') {
    return (
      <div className="alert alert-danger py-2 small mb-0" role="alert">
        {mensajeError}
      </div>
    );
  }

  return (
    <div className="visor-documental" ref={raizRef}>
      <div className="visor-barra">
        <div className="visor-datos" aria-live="polite">
          <span className="visor-dato visor-dato-formato">{formatoVisible}</span>
          {esModoLibro ? (
            <span className="visor-contador-hojas">
              Hojas{' '}
              <strong>
                {inicioLibro}
                {finLibro > inicioLibro ? `–${finLibro}` : ''}
              </strong>{' '}
              de <strong>{totalPaginas}</strong>
            </span>
          ) : (
            <span className="visor-contador-hojas">
              Hoja <strong>{paginaActual}</strong> de <strong>{totalPaginas}</strong>
            </span>
          )}
          {infoPagina && (
            <span className="visor-dato">
              {Math.round(infoPagina.ancho)} × {Math.round(infoPagina.alto)} {infoPagina.unidad}
            </span>
          )}
        </div>

        <div className="visor-controles">
          {totalPaginas > 1 && (
            <div className="visor-bloque visor-bloque-navegacion">
              <div className="visor-grupo" role="group" aria-label="Navegación de hojas">
                <button type="button" onClick={irAnterior} disabled={!puedeIrAnterior}>
                  Anterior
                </button>
                <button type="button" onClick={irSiguiente} disabled={!puedeIrSiguiente}>
                  Siguiente
                </button>
              </div>
            </div>
          )}

          <div className="visor-bloque visor-bloque-zoom">
            <div className="visor-grupo" role="group" aria-label="Zoom">
              <button
                type="button"
                onClick={() => cambiarZoom(-ZOOM_PASO)}
                disabled={!puedeReducirZoom}
                aria-label="Reducir zoom"
              >
                −
              </button>
              <span className="visor-grupo-valor">{Math.round(escalaVisible * 100)}%</span>
              <button
                type="button"
                onClick={() => cambiarZoom(ZOOM_PASO)}
                disabled={!puedeAmpliarZoom}
                aria-label="Ampliar zoom"
              >
                +
              </button>
              <button
                type="button"
                className={ajustarAncho ? 'activo' : ''}
                onClick={() => setAjustarAncho(true)}
                aria-pressed={ajustarAncho}
              >
                Ajustar
              </button>
            </div>
          </div>

          {modoPantallaCompleta && (
            <div className="visor-bloque visor-bloque-modos">
              <div className="visor-grupo" role="group" aria-label="Modo de lectura">
                <button
                  type="button"
                  className={modoLectura === 'hoja' ? 'activo' : ''}
                  onClick={() => setModoLectura('hoja')}
                  aria-pressed={modoLectura === 'hoja'}
                >
                  Hoja por hoja
                </button>
                <button
                  type="button"
                  className={modoLectura === 'libro' ? 'activo' : ''}
                  onClick={() => setModoLectura('libro')}
                  aria-pressed={modoLectura === 'libro'}
                >
                  Formato libro
                </button>
              </div>
            </div>
          )}

          {esAdmin && urlDescarga && (
            <div className="visor-bloque visor-bloque-descarga">
              <a
                href={urlDescarga}
                download={nombreDescarga(documento)}
                className="btn btn-sm visor-descargar"
              >
                <IconoDescargar size={15} />
                Descargar
              </a>
            </div>
          )}

          <div className="visor-bloque visor-bloque-pantalla">
            <div className="visor-grupo" role="group" aria-label="Pantalla completa">
              <button
                type="button"
                className={`visor-boton-pantalla${esPantallaCompleta ? ' activo' : ''}`}
                onClick={alternarPantallaCompleta}
                aria-pressed={esPantallaCompleta}
                aria-label={esPantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
                title={esPantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
              >
                <IconoPantallaCompleta size={16} activa={esPantallaCompleta} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`visor-escena visor-escena-mano${arrastrando ? ' visor-escena-arrastrando' : ''}`}
        ref={escenaRef}
        onPointerDown={iniciarArrastre}
        onPointerMove={moverArrastre}
        onPointerUp={terminarArrastre}
        onPointerCancel={terminarArrastre}
        onLostPointerCapture={terminarArrastre}
      >
        <div className="visor-escena-ancho" ref={contenedorRef}>
          {esTiff ? (
            <div className="visor-hoja">
              <canvas
                ref={lienzoRef}
                className="visor-lienzo"
                aria-label={`Hoja ${paginaActual} de ${totalPaginas} del documento ${documento.titulo}`}
              />
              <span className="visor-numero-hoja" aria-hidden="true">Hoja {paginaActual}</span>
            </div>
          ) : esModoLibro ? (
            spreadsPdf.map((spread) => (
              <div className="visor-libro" key={spread.inicio}>
                {spread.paginas.map((info) => (
                  <HojaPdf
                    key={info.numero}
                    pdf={pdfRef.current}
                    info={info}
                    activa={activas.has(info.numero)}
                    escala={escala}
                    ajustarAncho={ajustarAncho}
                    anchoContenedor={anchoPaginaVisible}
                    onError={manejarErrorHoja}
                    registrarHoja={registrarHoja}
                  />
                ))}
              </div>
            ))
          ) : (
            paginasPdf.map((info) => (
              <HojaPdf
                key={info.numero}
                pdf={pdfRef.current}
                info={info}
                activa={activas.has(info.numero)}
                escala={escala}
                ajustarAncho={ajustarAncho}
                anchoContenedor={anchoContenedor}
                onError={manejarErrorHoja}
                registrarHoja={registrarHoja}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
