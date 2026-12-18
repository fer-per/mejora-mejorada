import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { config } from '../../config/env.js';

const ANCHO_A4 = 595.28;
const ALTO_A4 = 841.89;
const MARGEN = 46;
const RESERVA_PIE = 30;

const COLOR_VINO = rgb(0.42, 0.1, 0.12);
const COLOR_VINO_OSCURO = rgb(0.31, 0.07, 0.09);
const COLOR_TINTA = rgb(0.16, 0.14, 0.13);
const COLOR_GRIS = rgb(0.4, 0.36, 0.34);
const COLOR_BORDE = rgb(0.86, 0.82, 0.79);
const COLOR_FONDO = rgb(0.976, 0.957, 0.94);
const COLOR_NEGRO = rgb(0, 0, 0);
const COLOR_GRIS_BW = rgb(0.35, 0.35, 0.35);
const COLOR_BORDE_BW = rgb(0.72, 0.72, 0.72);
const COLOR_FONDO_BW = rgb(0.92, 0.92, 0.92);
const COLOR_FILA_BW = rgb(0.965, 0.965, 0.965);

function texto(valor) {
  return String(valor ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
}

function numero(valor) {
  const convertido = Number(valor);
  if (!Number.isFinite(convertido)) return '0';
  return convertido.toLocaleString('es-PE');
}

function bytes(valor) {
  const convertido = Number(valor);
  if (!Number.isFinite(convertido) || convertido <= 0) return '0 B';
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB'];
  const indice = Math.min(Math.floor(Math.log(convertido) / Math.log(1024)), unidades.length - 1);
  const cantidad = convertido / 1024 ** indice;
  const decimales = cantidad >= 100 || indice === 0 ? 0 : 1;
  return `${cantidad.toLocaleString('es-PE', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })} ${unidades[indice]}`;
}

function fechaHora(valor) {
  if (!valor) return 'No registrado';
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return texto(valor);
  try {
    return new Intl.DateTimeFormat('es-PE', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'America/Lima',
    }).format(fecha);
  } catch {
    return fecha.toISOString();
  }
}

function porcentaje(total, parte) {
  const denominador = Number(total);
  const numerador = Number(parte);
  if (!Number.isFinite(denominador) || denominador <= 0) return 0;
  return Math.round((numerador / denominador) * 1000) / 10;
}

function anioDe(valor) {
  if (!valor) return 'Sin registro';
  const cadena = valor instanceof Date ? valor.toISOString() : String(valor);
  return cadena.slice(0, 4) || 'Sin registro';
}

function rangoTemporal(desde, hasta) {
  if (!desde && !hasta) return 'Sin rango registrado';
  return `${anioDe(desde)} - ${anioDe(hasta)}`;
}

function perfilLegible(perfil) {
  const mapa = {
    ADMINISTRADOR: 'Administrador',
    ARCHIVISTA: 'Archivista',
    USUARIO_EXTERNO: 'Usuario externo',
  };
  return mapa[perfil] ?? perfil ?? '-';
}

class DocumentoReporte {
  constructor(pdf, fuentes, logos, generadoEn) {
    this.pdf = pdf;
    this.font = fuentes.normal;
    this.bold = fuentes.bold;
    this.logos = logos;
    this.generadoEn = generadoEn;
    this.ancho = ANCHO_A4;
    this.alto = ALTO_A4;
    this.margen = MARGEN;
    this.anchoContenido = this.ancho - MARGEN * 2;
    this.paginas = [];
    this.primera = true;
    this.y = 0;
    this.agregarPagina();
  }

  get limiteInferior() {
    return this.margen + RESERVA_PIE;
  }

  agregarPagina() {
    const pagina = this.pdf.addPage([this.ancho, this.alto]);
    this.paginas.push(pagina);
    this.pagina = pagina;
    this.y = this.alto - this.margen;

    if (!this.primera) {
      const yCabecera = this.alto - this.margen + 8;
      this.pagina.drawText(texto('ARCHIVO REGIONAL DE AREQUIPA - SIARC-ARA'), {
        x: this.margen,
        y: yCabecera,
        size: 7.6,
        font: this.bold,
        color: COLOR_NEGRO,
      });
      const derecha = texto('Reporte de estado actual del sistema');
      this.pagina.drawText(derecha, {
        x: this.ancho - this.margen - this.font.widthOfTextAtSize(derecha, 7.6),
        y: yCabecera,
        size: 7.6,
        font: this.font,
        color: COLOR_GRIS_BW,
      });
      this.pagina.drawLine({
        start: { x: this.margen, y: yCabecera - 5 },
        end: { x: this.ancho - this.margen, y: yCabecera - 5 },
        thickness: 0.7,
        color: COLOR_BORDE_BW,
      });
      this.y = yCabecera - 18;
    } else {
      this.primera = false;
    }
  }

  asegurar(altura) {
    if (this.y - altura < this.limiteInferior) {
      this.agregarPagina();
    }
  }

  envolver(valor, fuente, tamano, anchoMax) {
    const limpio = texto(valor);
    const palabras = limpio.split(/\s+/).filter(Boolean);
    if (palabras.length === 0) return [''];

    const lineas = [];
    let actual = '';

    for (const palabra of palabras) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(prueba, tamano) <= anchoMax) {
        actual = prueba;
        continue;
      }
      if (actual) {
        lineas.push(actual);
      }
      if (fuente.widthOfTextAtSize(palabra, tamano) <= anchoMax) {
        actual = palabra;
        continue;
      }
      let parte = '';
      for (const caracter of palabra) {
        const candidata = parte + caracter;
        if (fuente.widthOfTextAtSize(candidata, tamano) <= anchoMax) {
          parte = candidata;
        } else {
          if (parte) lineas.push(parte);
          parte = caracter;
        }
      }
      actual = parte;
    }

    if (actual) lineas.push(actual);
    return lineas;
  }

  parrafo(valor, opciones = {}) {
    const {
      size = 9.6,
      color = COLOR_NEGRO,
      font = this.font,
      sangria = 0,
      espacioDespues = 8,
      interlineado = 1.45,
    } = opciones;
    const ancho = this.anchoContenido - sangria;
    const lineas = this.envolver(valor, font, size, ancho);
    const alturaLinea = size * interlineado;

    for (const linea of lineas) {
      this.asegurar(alturaLinea);
      this.pagina.drawText(linea, {
        x: this.margen + sangria,
        y: this.y - size,
        size,
        font,
        color,
      });
      this.y -= alturaLinea;
    }
    this.y -= espacioDespues;
  }

  seccion(titulo) {
    this.asegurar(38);
    this.y -= 4;
    this.pagina.drawText(texto(titulo), {
      x: this.margen,
      y: this.y - 12,
      size: 12,
      font: this.bold,
      color: COLOR_NEGRO,
    });
    this.y -= 18;
    this.pagina.drawLine({
      start: { x: this.margen, y: this.y },
      end: { x: this.ancho - this.margen, y: this.y },
      thickness: 1,
      color: COLOR_NEGRO,
    });
    this.y -= 12;
  }

  subtitulo(titulo) {
    this.asegurar(52);
    this.y -= 2;
    this.pagina.drawText(texto(titulo), {
      x: this.margen,
      y: this.y - 9.5,
      size: 9.6,
      font: this.bold,
      color: COLOR_NEGRO,
    });
    this.y -= 16;
  }

  indicadores(items) {
    const cantidad = items.length;
    const separacion = 8;
    const ancho = (this.anchoContenido - separacion * (cantidad - 1)) / cantidad;
    const altura = 48;

    this.asegurar(altura + 12);

    items.forEach((item, indice) => {
      const x = this.margen + indice * (ancho + separacion);
      const yCaja = this.y - altura;

      this.pagina.drawRectangle({
        x,
        y: yCaja,
        width: ancho,
        height: altura,
        color: rgb(0.975, 0.975, 0.975),
        borderColor: COLOR_NEGRO,
        borderWidth: 0.7,
      });
      this.pagina.drawRectangle({
        x,
        y: this.y - 3,
        width: ancho,
        height: 3,
        color: COLOR_NEGRO,
      });
      this.pagina.drawText(texto(item.etiqueta.toUpperCase()), {
        x: x + 7,
        y: this.y - 16,
        size: 6.4,
        font: this.bold,
        color: COLOR_GRIS_BW,
      });
      this.pagina.drawText(texto(item.valor), {
        x: x + 7,
        y: this.y - 36,
        size: 15,
        font: this.bold,
        color: COLOR_NEGRO,
      });
    });

    this.y -= altura + 12;
  }

  dibujarEncabezadoTabla(columnas, anchos, alinearDerecha, size) {
    const altura = 18;
    const padding = 4;

    this.pagina.drawRectangle({
      x: this.margen,
      y: this.y - altura,
      width: this.anchoContenido,
      height: altura,
      color: COLOR_FONDO_BW,
    });

    let x = this.margen;
    columnas.forEach((columna, indice) => {
      const etiqueta = texto(columna);
      const anchoTexto = this.bold.widthOfTextAtSize(etiqueta, size);
      const alinear = alinearDerecha.includes(indice);
      this.pagina.drawText(etiqueta, {
        x: alinear ? x + anchos[indice] - padding - anchoTexto : x + padding,
        y: this.y - altura + 5.5,
        size,
        font: this.bold,
        color: COLOR_NEGRO,
      });
      x += anchos[indice];
    });

    this.pagina.drawLine({
      start: { x: this.margen, y: this.y - altura },
      end: { x: this.ancho - this.margen, y: this.y - altura },
      thickness: 0.8,
      color: COLOR_NEGRO,
    });
    this.y -= altura;
  }

  tabla(columnas, filas, opciones = {}) {
    const {
      proporciones,
      alinearDerecha = [],
      size = 8.4,
    } = opciones;
    const padding = 4;
    const interlineado = 1.35;
    const totalProporciones = proporciones?.length
      ? proporciones.reduce((total, valor) => total + valor, 0)
      : columnas.length;
    const anchos = proporciones?.length
      ? proporciones.map((valor) => (this.anchoContenido * valor) / totalProporciones)
      : columnas.map(() => this.anchoContenido / columnas.length);

    this.asegurar(62);
    this.dibujarEncabezadoTabla(columnas, anchos, alinearDerecha, size);

    filas.forEach((fila, indiceFila) => {
      const celdas = fila.map((valorCelda, indiceColumna) =>
        this.envolver(
          valorCelda,
          this.font,
          size,
          Math.max(10, anchos[indiceColumna] - padding * 2),
        ),
      );
      const maxLineas = Math.max(...celdas.map((lineas) => lineas.length), 1);
      const alturaFila = maxLineas * size * interlineado + padding * 2;

      if (this.y - alturaFila < this.limiteInferior) {
        this.agregarPagina();
        this.dibujarEncabezadoTabla(columnas, anchos, alinearDerecha, size);
      }

      if (indiceFila % 2 === 1) {
        this.pagina.drawRectangle({
          x: this.margen,
          y: this.y - alturaFila,
          width: this.anchoContenido,
          height: alturaFila,
          color: COLOR_FILA_BW,
        });
      }

      let x = this.margen;
      celdas.forEach((lineas, indiceColumna) => {
        const alinear = alinearDerecha.includes(indiceColumna);
        lineas.forEach((linea, indiceLinea) => {
          const anchoTexto = this.font.widthOfTextAtSize(linea, size);
          this.pagina.drawText(linea, {
            x: alinear
              ? x + anchos[indiceColumna] - padding - anchoTexto
              : x + padding,
            y: this.y - padding - size - indiceLinea * size * interlineado,
            size,
            font: this.font,
            color: COLOR_NEGRO,
          });
        });
        x += anchos[indiceColumna];
      });

      this.pagina.drawLine({
        start: { x: this.margen, y: this.y - alturaFila },
        end: { x: this.ancho - this.margen, y: this.y - alturaFila },
        thickness: 0.4,
        color: COLOR_BORDE_BW,
      });
      this.y -= alturaFila;
    });

    this.y -= 10;
  }

  portada(datos) {
    const logos = this.logos ?? {};
    const yLogo = this.alto - this.margen - 44;

    if (logos.ara) {
      const dimensiones = logos.ara.scaleToFit(150, 44);
      this.pagina.drawImage(logos.ara, {
        x: this.margen,
        y: yLogo,
        width: dimensiones.width,
        height: dimensiones.height,
      });
    }
    if (logos.gra) {
      const dimensiones = logos.gra.scaleToFit(150, 44);
      this.pagina.drawImage(logos.gra, {
        x: this.ancho - this.margen - dimensiones.width,
        y: yLogo,
        width: dimensiones.width,
        height: dimensiones.height,
      });
    }

    this.y = this.alto - this.margen - 52;

    const institucion = 'ARCHIVO REGIONAL DE AREQUIPA';
    this.pagina.drawText(texto(institucion), {
      x: (this.ancho - this.bold.widthOfTextAtSize(institucion, 12.5)) / 2,
      y: this.y - 12.5,
      size: 12.5,
      font: this.bold,
      color: COLOR_VINO_OSCURO,
    });
    this.y -= 18;

    const gobierno = 'GOBIERNO REGIONAL DE AREQUIPA';
    this.pagina.drawText(texto(gobierno), {
      x: (this.ancho - this.font.widthOfTextAtSize(gobierno, 8.4)) / 2,
      y: this.y - 8.4,
      size: 8.4,
      font: this.font,
      color: COLOR_GRIS,
    });
    this.y -= 16;

    this.pagina.drawLine({
      start: { x: this.margen, y: this.y },
      end: { x: this.ancho - this.margen, y: this.y },
      thickness: 2,
      color: COLOR_VINO,
    });
    this.y -= 20;

    const titulo = 'REPORTE DE ESTADO ACTUAL DEL SISTEMA';
    this.pagina.drawText(texto(titulo), {
      x: (this.ancho - this.bold.widthOfTextAtSize(titulo, 16)) / 2,
      y: this.y - 16,
      size: 16,
      font: this.bold,
      color: COLOR_VINO,
    });
    this.y -= 22;

    const subtitulo = 'Sistema de Consultas Documentarias - SIARC-ARA';
    this.pagina.drawText(texto(subtitulo), {
      x: (this.ancho - this.font.widthOfTextAtSize(subtitulo, 10)) / 2,
      y: this.y - 10,
      size: 10,
      font: this.font,
      color: COLOR_TINTA,
    });
    this.y -= 14;

    const descripcion =
      'Estado operativo, acervo documental, estructura archivística, usuarios y seguridad';
    this.pagina.drawText(texto(descripcion), {
      x: (this.ancho - this.font.widthOfTextAtSize(descripcion, 8.6)) / 2,
      y: this.y - 8.6,
      size: 8.6,
      font: this.font,
      color: COLOR_GRIS,
    });
    this.y -= 26;

    const solicitante = datos.usuarioSolicitante ?? {};
    const filas = [
      [
        ['FECHA DE GENERACIÓN', fechaHora(datos.generadoEn)],
        ['SOLICITADO POR', `${solicitante.nombreCompleto ?? 'Sistema'} (${perfilLegible(solicitante.perfil)})`],
      ],
      [
        ['BASE DE DATOS / ESQUEMA', `${datos.sistema?.base ?? '-'} / ${datos.sistema?.esquema ?? '-'}`],
        ['MOTOR DE BASE DE DATOS', `PostgreSQL ${datos.sistema?.version ?? '-'}`],
      ],
    ];
    const alturaFila = 30;
    const alturaCaja = filas.length * alturaFila + 12;
    const yCaja = this.y - alturaCaja;
    const mitad = this.margen + this.anchoContenido / 2;

    this.pagina.drawRectangle({
      x: this.margen,
      y: yCaja,
      width: this.anchoContenido,
      height: alturaCaja,
      color: COLOR_FONDO,
      borderColor: COLOR_BORDE,
      borderWidth: 0.6,
    });
    this.pagina.drawLine({
      start: { x: mitad, y: yCaja + 6 },
      end: { x: mitad, y: this.y - 6 },
      thickness: 0.5,
      color: COLOR_BORDE,
    });

    filas.forEach((fila, indiceFila) => {
      const yFila = this.y - 6 - indiceFila * alturaFila;
      fila.forEach((celda, indiceColumna) => {
        const x = this.margen + 10 + indiceColumna * (this.anchoContenido / 2);
        this.pagina.drawText(texto(celda[0]), {
          x,
          y: yFila - 9,
          size: 6.8,
          font: this.bold,
          color: COLOR_GRIS,
        });
        this.pagina.drawText(texto(celda[1]), {
          x,
          y: yFila - 21,
          size: 8.8,
          font: this.font,
          color: COLOR_TINTA,
        });
      });
    });

    this.y = yCaja - 10;
  }

  finalizar() {
    const total = this.paginas.length;
    this.paginas.forEach((pagina, indice) => {
      const y = 26;
      pagina.drawLine({
        start: { x: this.margen, y: y + 8 },
        end: { x: this.ancho - this.margen, y: y + 8 },
        thickness: 0.5,
        color: COLOR_BORDE_BW,
      });
      const izquierda = texto('SIARC-ARA - Documento generado automáticamente');
      pagina.drawText(izquierda, {
        x: this.margen,
        y,
        size: 7.4,
        font: this.font,
        color: COLOR_GRIS_BW,
      });
      const derecha = texto(`Página ${indice + 1} de ${total}`);
      pagina.drawText(derecha, {
        x: this.ancho - this.margen - this.font.widthOfTextAtSize(derecha, 7.4),
        y,
        size: 7.4,
        font: this.font,
        color: COLOR_GRIS_BW,
      });
    });
  }
}

function filasDistribucion(items, etiquetaClave = 'etiqueta') {
  const filas = (items ?? []).map((item) => [
    item[etiquetaClave] ?? item.etiqueta ?? '-',
    numero(item.total),
  ]);
  return filas.length > 0 ? filas : [['Sin registros', '0']];
}

function agregarTablaDistribucion(doc, titulo, items, etiquetaClave = 'etiqueta', size = 8.4) {
  doc.subtitulo(titulo);
  doc.tabla(['Concepto', 'Documentos'], filasDistribucion(items, etiquetaClave), {
    proporciones: [0.8, 0.2],
    alinearDerecha: [1],
    size,
  });
}

function agregarContenido(doc, datos) {
  const acervo = datos.acervo ?? {};
  const distribuciones = datos.distribuciones ?? {};
  const usuarios = datos.usuarios;
  const porcentajeDigitalizacion = porcentaje(acervo.documentos, acervo.digitalizados);
  const totalDocumentos = (Number(acervo.documentos) || 0) + (Number(acervo.anulados) || 0);

  doc.seccion('1. Resumen ejecutivo');
  doc.indicadores([
    { etiqueta: 'Documentos activos', valor: numero(acervo.documentos) },
    { etiqueta: 'Con archivo PDF', valor: numero(acervo.digitalizados) },
    { etiqueta: 'Sin archivo PDF', valor: numero(acervo.sinArchivo) },
    { etiqueta: 'Digitalización', valor: `${porcentajeDigitalizacion}%` },
  ]);
  doc.parrafo(
    `El Sistema de Consultas Documentarias del Archivo Regional de Arequipa (SIARC-ARA) se encuentra operativo al ${fechaHora(datos.generadoEn)}. El acervo registra ${numero(totalDocumentos)} documentos en total: ${numero(acervo.documentos)} activos y ${numero(acervo.anulados)} anulados. De los documentos activos, ${numero(acervo.digitalizados)} cuentan con archivo digital (${porcentajeDigitalizacion}%) y ${numero(acervo.sinArchivo)} permanecen pendientes de digitalización. El volumen de los archivos digitales almacenados asciende a ${bytes(acervo.tamanoBytes)}.`,
  );
  doc.parrafo(
    `La estructura archivística está conformada por ${numero(acervo.titulos)} títulos de escritura, ${numero(acervo.registros)} registros, ${numero(acervo.protocolos)} protocolos, ${numero(acervo.anios)} años de protocolo, ${numero(acervo.fondos)} fondos documentales, ${numero(acervo.repositorios)} repositorios, ${numero(acervo.escribanos)} escribanos y ${numero(acervo.interesados)} interesados vinculados mediante ${numero(acervo.roles)} roles. El rango temporal del acervo activo comprende de ${anioDe(acervo.desde)} a ${anioDe(acervo.hasta)}.`,
  );

  doc.seccion('2. Estado del acervo documental');
  doc.tabla(
    ['Indicador', 'Valor'],
    [
      ['Documentos activos', numero(acervo.documentos)],
      ['Documentos anulados', numero(acervo.anulados)],
      [
        'Documentos con y sin archivo PDF',
        `${numero(acervo.digitalizados)} con PDF / ${numero(acervo.sinArchivo)} sin PDF`,
      ],
      ['Documentos digitalizados', numero(acervo.digitalizados)],
      ['Documentos sin archivo digital', numero(acervo.sinArchivo)],
      ['Porcentaje de digitalización', `${porcentajeDigitalizacion}%`],
      ['Tamaño de archivos digitales', bytes(acervo.tamanoBytes)],
      ['Rango temporal', rangoTemporal(acervo.desde, acervo.hasta)],
      ['Títulos de escritura', numero(acervo.titulos)],
      ['Registros', numero(acervo.registros)],
      ['Protocolos', numero(acervo.protocolos)],
      ['Años de protocolo', numero(acervo.anios)],
      ['Fondos documentales', numero(acervo.fondos)],
      ['Repositorios', numero(acervo.repositorios)],
      ['Escribanos', numero(acervo.escribanos)],
      ['Interesados', numero(acervo.interesados)],
      ['Roles de interesados', numero(acervo.roles)],
    ],
    { proporciones: [0.42, 0.58] },
  );

  doc.seccion('3. Distribución del acervo documental');
  agregarTablaDistribucion(doc, '3.1 Documentos por año', distribuciones.porAnio, 'anio');
  agregarTablaDistribucion(doc, '3.2 Tipología documental', distribuciones.porTipologia, 'etiqueta', 7.8);
  agregarTablaDistribucion(doc, '3.3 Estado de conservación', distribuciones.porConservacion);
  agregarTablaDistribucion(doc, '3.4 Fondos documentales', distribuciones.porFondo);
  agregarTablaDistribucion(doc, '3.5 Series documentales', distribuciones.porSerie);

  let numeroSeccion = 4;
  const tieneUsuarios = Boolean(
    usuarios && (usuarios.porPerfil?.length || usuarios.lista?.length),
  );

  if (tieneUsuarios) {
    doc.seccion(`${numeroSeccion}. Usuarios`);
    let subseccion = 1;

    if (usuarios.porPerfil?.length) {
      doc.subtitulo(`${numeroSeccion}.${subseccion} Usuarios por perfil`);
      subseccion += 1;
      doc.tabla(
        ['Perfil', 'Cantidad'],
        usuarios.porPerfil.map((fila) => [perfilLegible(fila.etiqueta), numero(fila.total)]),
        { proporciones: [0.7, 0.3], alinearDerecha: [1] },
      );
    }

    if (usuarios.lista?.length) {
      doc.subtitulo(`${numeroSeccion}.${subseccion} Listado de usuarios`);
      doc.tabla(
        ['Usuario', 'Nombre completo', 'Correo', 'Perfil', 'Estado'],
        usuarios.lista.map((usuario) => [
          usuario.nombreUsuario,
          usuario.nombreCompleto,
          usuario.correo,
          perfilLegible(usuario.perfil),
          usuario.estado,
        ]),
        { proporciones: [0.15, 0.25, 0.3, 0.15, 0.15], size: 7.8 },
      );
    }

    numeroSeccion += 1;
  }

  doc.seccion(`${numeroSeccion}. Observaciones y recomendaciones`);
  doc.parrafo(
    `El sistema se encuentra operativo y la digitalización alcanza el ${porcentajeDigitalizacion}% del acervo activo. A partir del estado actual se formulan las siguientes observaciones:`,
  );

  const pendientes = Number(acervo.sinArchivo) || 0;
  const recomendaciones = [];
  if (pendientes > 0) {
    recomendaciones.push(
      `Se encuentran ${numero(pendientes)} documentos activos sin archivo digital; se recomienda programar su digitalización para completar su disponibilidad en línea.`,
    );
  }
  if ((Number(acervo.anulados) || 0) > 0) {
    recomendaciones.push(
      `Existen ${numero(acervo.anulados)} documentos anulados que se conservan en el historial y no participan en las consultas activas.`,
    );
  }
  recomendaciones.push(
    'Se recomienda mantener respaldos periódicos de la base de datos y del repositorio digital, así como revisar los registros de auditoría del sistema.',
  );

  recomendaciones.forEach((recomendacion) => {
    doc.parrafo(`- ${recomendacion}`, { size: 9.3, sangria: 8, espacioDespues: 4 });
  });

  doc.parrafo(
    `El presente documento constituye un corte del estado del sistema al ${fechaHora(datos.generadoEn)} y fue generado automáticamente por el módulo de reportes de SIARC-ARA.`,
    { size: 9, color: COLOR_GRIS_BW, espacioDespues: 0 },
  );
}

export async function generarPdfReporte(datos) {
  const pdf = await PDFDocument.create();
  pdf.setTitle('Reporte de estado actual del sistema - SIARC-ARA');
  pdf.setAuthor('Archivo Regional de Arequipa');
  pdf.setSubject('Estado operativo, acervo documental, estructura y seguridad');
  pdf.setCreator('SIARC-ARA');

  const normal = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const logos = {};

  try {
    const rutaAra = path.join(config.rutas.frontend, 'marcas', 'logo-ara.png');
    if (fs.existsSync(rutaAra)) {
      logos.ara = await pdf.embedPng(fs.readFileSync(rutaAra));
    }
  } catch {
    /* si el logotipo no está disponible, el reporte continúa sin imagen */
  }
  try {
    const rutaGra = path.join(config.rutas.frontend, 'marcas', 'logo-gra.png');
    if (fs.existsSync(rutaGra)) {
      logos.gra = await pdf.embedPng(fs.readFileSync(rutaGra));
    }
  } catch {
    /* si el logotipo no está disponible, el reporte continúa sin imagen */
  }

  const documento = new DocumentoReporte(
    pdf,
    { normal, bold },
    logos,
    datos.generadoEn,
  );
  documento.portada(datos);
  agregarContenido(documento, datos);
  documento.finalizar();

  const bytesPdf = await pdf.save();
  return Buffer.from(bytesPdf);
}
