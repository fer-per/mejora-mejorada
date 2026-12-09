import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import pg from 'pg';
import { PDFDocument } from 'pdf-lib';

const { Pool } = pg;

const rutaScript = path.dirname(fileURLToPath(import.meta.url));
const rutaBackend = path.resolve(rutaScript, '..');
const rutaProyecto = path.resolve(rutaBackend, '..');
const rutaImagenes = path.resolve(rutaProyecto, '..', 'Imagenes-pruebas-doc');
const rutaManifiesto = path.join(rutaProyecto, 'pruebas', 'acervo-pruebas', 'manifiesto.json');
const rutaRepositorio = path.resolve(rutaBackend, process.env.RUTA_REPOSITORIO ?? '../storage/repositorio');
const RAIZ_ACERVO = 'acervo-pruebas';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function limpiarSegmento(valor, respaldo = 'SIN DATO') {
  const texto = String(valor ?? '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .trim();
  return (texto || respaldo).slice(0, 120);
}

function contarFolios(texto) {
  const numeros = String(texto ?? '').match(/\d+/g)?.map(Number) ?? [];
  if (numeros.length >= 2) return Math.max(1, Math.abs(numeros[1] - numeros[0]) + 1);
  return 1;
}

function normalizarConservacion(valor) {
  const texto = String(valor ?? '').trim().toUpperCase();
  if (texto.includes('REGULAR')) return 'Regular';
  if (texto.includes('MALO')) return 'Malo';
  return 'Bueno';
}

function nombreArchivoPdf(doc) {
  const interesados = doc.interesados?.length ? doc.interesados : ['SIN INTERESADO'];
  const nombre = interesados[1] ?? interesados[0];
  return `${limpiarSegmento(nombre, 'SIN INTERESADO')}.pdf`;
}

function rutaDocumento(doc) {
  return [
    RAIZ_ACERVO,
    limpiarSegmento(doc.siglo),
    limpiarSegmento(doc.fondo),
    limpiarSegmento(doc.escribano),
    limpiarSegmento(doc.anio),
    limpiarSegmento(`PROTOCOLO ${doc.protocolo}`),
    limpiarSegmento(`REGISTRO ${doc.registro}`),
    limpiarSegmento(doc.tipo),
    limpiarSegmento(doc.mesNombre ?? `${String(doc.mes).padStart(2, '0')}. ${MESES[doc.mes - 1]}`),
    limpiarSegmento(doc.interesados?.[0], 'SIN INTERESADO'),
    nombreArchivoPdf(doc),
  ];
}

async function convertirAPdf(origen, destino, titulo) {
  const bytes = await fs.readFile(origen);
  const pdf = await PDFDocument.create();
  const extension = path.extname(origen).toLowerCase();
  const imagen = extension === '.png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);

  const A4 = { ancho: 595.28, alto: 841.89 };
  const margen = 24;
  const escala = Math.min(
    (A4.ancho - margen * 2) / imagen.width,
    (A4.alto - margen * 2) / imagen.height,
  );
  const ancho = imagen.width * escala;
  const alto = imagen.height * escala;
  const pagina = pdf.addPage([A4.ancho, A4.alto]);
  pagina.drawImage(imagen, {
    x: (A4.ancho - ancho) / 2,
    y: (A4.alto - alto) / 2,
    width: ancho,
    height: alto,
  });

  pdf.setTitle(titulo);
  pdf.setSubject('Documento de prueba del acervo SIARC-ARA');
  pdf.setCreator('SIARC-ARA');
  pdf.setProducer('SIARC-ARA');

  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.writeFile(destino, await pdf.save());
  const info = await fs.stat(destino);
  return info.size;
}

function crearMiniatura(origen, destino) {
  const escapar = (valor) => valor.replace(/'/g, "''");
  const script = `
Add-Type -AssemblyName System.Drawing
$origen = '${escapar(origen)}'
$destino = '${escapar(destino)}'
$imagen = [System.Drawing.Image]::FromFile($origen)
$ancho = 240
$alto = 340
$escala = [Math]::Min($ancho / $imagen.Width, $alto / $imagen.Height)
$dibujoAncho = [int]($imagen.Width * $escala)
$dibujoAlto = [int]($imagen.Height * $escala)
$mapa = New-Object System.Drawing.Bitmap $ancho, $alto
$grafico = [System.Drawing.Graphics]::FromImage($mapa)
$grafico.Clear([System.Drawing.Color]::White)
$grafico.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$grafico.DrawImage($imagen, [int](($ancho - $dibujoAncho) / 2), [int](($alto - $dibujoAlto) / 2), $dibujoAncho, $dibujoAlto)
$mapa.Save($destino, [System.Drawing.Imaging.ImageFormat]::Png)
$grafico.Dispose()
$mapa.Dispose()
$imagen.Dispose()
`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: 'pipe' });
}

async function buscarOCrear(cliente, consulta, valores, insercion) {
  const { rows } = await cliente.query(consulta, valores);
  if (rows[0]) return rows[0].id;
  const creado = await cliente.query(insercion.sql, insercion.valores);
  return creado.rows[0].id;
}

async function principal() {
  const manifiesto = JSON.parse(await fs.readFile(rutaManifiesto, 'utf8'));
  const documentos = manifiesto.documentos ?? [];
  if (!documentos.length) throw new Error('El manifiesto no contiene documentos.');

  console.log(`[acervo] Documentos a procesar: ${documentos.length}`);
  console.log(`[acervo] Repositorio: ${rutaRepositorio}`);

  for (const carpeta of [path.join(rutaRepositorio, RAIZ_ACERVO), path.join(rutaRepositorio, 'miniaturas-pruebas')]) {
    await fs.rm(carpeta, { recursive: true, force: true });
  }

  const preparados = [];
  for (const [indice, doc] of documentos.entries()) {
    const origen = path.join(rutaImagenes, doc.imagen);
    const partes = rutaDocumento(doc);
    const destino = path.join(rutaRepositorio, ...partes);
    const nombrePdf = partes[partes.length - 1];
    const tamano = await convertirAPdf(origen, destino, doc.tipo);
    const rutaRelativa = partes.join('/');

    const miniaturaNombre = `${String(indice + 1).padStart(2, '0')}-${path.basename(nombrePdf, '.pdf')}.png`;
    const miniaturaRelativa = `miniaturas-pruebas/${miniaturaNombre}`;
    const miniaturaAbsoluta = path.join(rutaRepositorio, 'miniaturas-pruebas', miniaturaNombre);
    await fs.mkdir(path.dirname(miniaturaAbsoluta), { recursive: true });
    crearMiniatura(origen, miniaturaAbsoluta);

    preparados.push({ ...doc, rutaRelativa, rutaMiniatura: miniaturaRelativa, tamano, rutaAbsoluta: destino });
    console.log(`[acervo] ${String(indice + 1).padStart(2, '0')}/${documentos.length} ${rutaRelativa}`);
  }

  const pool = new Pool({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'siarc_db',
  });

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    const siglo = manifiesto.repositorio?.siglo ?? preparados[0].siglo;
    const numeroRepositorio = manifiesto.repositorio?.numero ?? 'N7';
    const repositorioId = await buscarOCrear(
      cliente,
      'SELECT id FROM siarc.repositorio WHERE siglo = $1 AND numero = $2',
      [siglo, numeroRepositorio],
      {
        sql: 'INSERT INTO siarc.repositorio (siglo, numero) VALUES ($1, $2) RETURNING id',
        valores: [siglo, numeroRepositorio],
      },
    );

    const fondoId = await buscarOCrear(
      cliente,
      'SELECT id FROM siarc.fondo WHERE id_repositorio = $1 AND denominacion = $2',
      [repositorioId, manifiesto.fondo.denominacion],
      {
        sql: 'INSERT INTO siarc.fondo (id_repositorio, denominacion, descripcion) VALUES ($1, $2, $3) RETURNING id',
        valores: [repositorioId, manifiesto.fondo.denominacion, manifiesto.fondo.descripcion],
      },
    );

    const escribanoId = await buscarOCrear(
      cliente,
      'SELECT id FROM siarc.entidad_escribano WHERE id_fondo = $1 AND nombre_completo = $2',
      [fondoId, manifiesto.escribano.nombre],
      {
        sql: 'INSERT INTO siarc.entidad_escribano (id_fondo, nombre_completo, periodo_ejercicio, seccion) VALUES ($1, $2, $3, $4) RETURNING id',
        valores: [fondoId, manifiesto.escribano.nombre, manifiesto.escribano.periodo, manifiesto.escribano.seccion],
      },
    );

    for (const doc of preparados) {
      const protocoloId = await buscarOCrear(
        cliente,
        'SELECT id FROM siarc.protocolo WHERE id_fondo = $1 AND id_escribano = $2 AND numero = $3',
        [fondoId, escribanoId, doc.protocolo],
        {
          sql: 'INSERT INTO siarc.protocolo (id_fondo, id_escribano, numero) VALUES ($1, $2, $3) RETURNING id',
          valores: [fondoId, escribanoId, doc.protocolo],
        },
      );

      const anioId = await buscarOCrear(
        cliente,
        'SELECT id FROM siarc.anio_protocolo WHERE id_protocolo = $1 AND anio = $2',
        [protocoloId, doc.anio],
        {
          sql: 'INSERT INTO siarc.anio_protocolo (id_protocolo, anio) VALUES ($1, $2) RETURNING id',
          valores: [protocoloId, doc.anio],
        },
      );

      const registroId = await buscarOCrear(
        cliente,
        'SELECT id FROM siarc.registro WHERE id_anio_protocolo = $1 AND numero = $2',
        [anioId, doc.registro],
        {
          sql: 'INSERT INTO siarc.registro (id_anio_protocolo, numero) VALUES ($1, $2) RETURNING id',
          valores: [anioId, doc.registro],
        },
      );

      const folios = contarFolios(doc.folios);
      const interesados = doc.interesados.length ? doc.interesados : ['SIN INTERESADO'];
      const alcance = doc.alcance || `${doc.tipo} otorgado por ${interesados.join(', ')} en ${doc.lugar || 'Arequipa'}.`;
      const descriptores = [doc.tipo, ...interesados, doc.lugar].filter(Boolean).join(', ');
      const ubicacion = `Protocolo ${doc.protocolo}, Registro ${doc.registro}, folios ${doc.folios || folios}`;
      const conservacion = normalizarConservacion(doc.conservacion);

      const existente = await cliente.query(
        `SELECT id, id_titulo_escritura FROM siarc.archivo
          WHERE nombre_original = $1 AND ruta_archivo LIKE 'acervo-pruebas/%'`,
        [doc.imagen],
      );

      let tituloId;
      if (existente.rows[0]) {
        tituloId = existente.rows[0].id_titulo_escritura;
        await cliente.query(
          'UPDATE siarc.titulo_escritura SET id_registro = $1, nombre = $2, mes = $3 WHERE id = $4',
          [registroId, doc.tipo, doc.mes, tituloId],
        );
        await cliente.query(
          `UPDATE siarc.archivo SET
             id_titulo_escritura = $1, tipologia_documental = $2, serie = $3, subserie = $4,
             folios = $5, formato = $6, estado_conservacion = $7, alcance_contenido = $8,
             descriptores = $9, fecha_produccion = $10, ruta_archivo = $11, ruta_miniatura = $12,
             observaciones = $13, ubicacion_fisica = $14, nombre_original = $15, tamano_bytes = $16,
             id_usuario_carga = $17, fecha_actualizacion = now(), anulado = false
           WHERE id = $18`,
          [tituloId, doc.tipo, 'Protocolos Notariales', doc.tipo, folios, 'PDF/A', conservacion,
            alcance, descriptores, doc.fecha, doc.rutaRelativa, doc.rutaMiniatura, doc.observaciones, ubicacion,
            doc.imagen, doc.tamano, 1, existente.rows[0].id],
        );
      } else {
        const titulo = await cliente.query(
          'INSERT INTO siarc.titulo_escritura (id_registro, nombre, mes) VALUES ($1, $2, $3) RETURNING id',
          [registroId, doc.tipo, doc.mes],
        );
        tituloId = titulo.rows[0].id;
        await cliente.query(
          `INSERT INTO siarc.archivo (
             id_titulo_escritura, id_usuario_carga, tipologia_documental, serie, subserie,
             folios, formato, estado_conservacion, alcance_contenido, descriptores,
             fecha_produccion, ruta_archivo, ruta_miniatura, observaciones, ubicacion_fisica,
             nombre_original, tamano_bytes
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
          [tituloId, 1, doc.tipo, 'Protocolos Notariales', doc.tipo, folios, 'PDF/A', conservacion,
            alcance, descriptores, doc.fecha, doc.rutaRelativa, doc.rutaMiniatura, doc.observaciones,
            ubicacion, doc.imagen, doc.tamano],
        );
      }

      await cliente.query('DELETE FROM siarc.rol_interesado WHERE id_titulo_escritura = $1', [tituloId]);
      for (const [indice, nombre] of interesados.entries()) {
        const interesadoId = await buscarOCrear(
          cliente,
          'SELECT id FROM siarc.interesado WHERE nombre = $1',
          [nombre],
          {
            sql: 'INSERT INTO siarc.interesado (nombre) VALUES ($1) RETURNING id',
            valores: [nombre],
          },
        );
        await cliente.query(
          'INSERT INTO siarc.rol_interesado (id_titulo_escritura, id_interesado, rol) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [tituloId, interesadoId, indice === 0 ? 'Solicitante' : 'Interesado'],
        );
      }
    }

    await cliente.query(
      `UPDATE siarc.entidad_escribano e SET cantidad_protocolos = (
         SELECT count(*) FROM siarc.protocolo p WHERE p.id_escribano = e.id
       ) WHERE e.id = $1`,
      [escribanoId],
    );
    await cliente.query(
      `UPDATE siarc.protocolo p SET cantidad_registros = (
         SELECT count(*) FROM siarc.registro r
           JOIN siarc.anio_protocolo ap ON ap.id = r.id_anio_protocolo
          WHERE ap.id_protocolo = p.id
       ) WHERE p.id_fondo = $1`,
      [fondoId],
    );
    await cliente.query(
      `UPDATE siarc.registro r SET cantidad_documentos = (
         SELECT count(*) FROM siarc.titulo_escritura te
           JOIN siarc.archivo a ON a.id_titulo_escritura = te.id
          WHERE te.id_registro = r.id
       ) WHERE r.id_anio_protocolo IN (
         SELECT ap.id FROM siarc.anio_protocolo ap WHERE ap.id_protocolo IN (
           SELECT p.id FROM siarc.protocolo p WHERE p.id_fondo = $1
         )
       )`,
      [fondoId],
    );

    await cliente.query('COMMIT');
    console.log(`[acervo] Metadatos cargados en ${process.env.DB_NAME}.`);
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
    await pool.end();
  }

  console.log('[acervo] Listo.');
}

principal().catch((error) => {
  console.error('[acervo] Error:', error);
  process.exitCode = 1;
});
