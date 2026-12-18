import fs from 'node:fs';
import path from 'node:path';
import { escanearRepositorio, vincularAsignaciones } from '../src/modules/documentos/acervo.service.js';

const MODO = (process.env.SIARC_MODO || 'scan').toLowerCase();
const LOTE = Number(process.env.SIARC_LOTE || 200);
const OUT = path.resolve('scripts');

function top(map, n = 10) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

async function main() {
  console.log(`[${new Date().toISOString()}] Escaneando repositorio...`);
  const scan = await escanearRepositorio();
  const resumen = {
    totalArchivos: scan.totalArchivos,
    validos: scan.validos,
    invalidos: scan.invalidos,
    yaRegistrados: scan.yaRegistrados,
    vinculables: scan.vinculables,
    ambiguos: scan.ambiguos,
    sinCoincidencia: scan.sinCoincidencia,
    faltantesEnDisco: scan.faltantesEnDisco,
    duracionMs: scan.duracionMs,
  };
  console.log('RESUMEN ' + JSON.stringify(resumen));

  const actionables = scan.actionables || [];
  const candidatosVinculables = actionables.filter(
    (a) => a.estado === 'vinculable' && a.candidato && a.candidato.id,
  );
  const vistosDoc = new Set();
  const vinculables = [];
  let archivosExtraMismoDoc = 0;
  for (const a of candidatosVinculables) {
    if (vistosDoc.has(a.candidato.id)) {
      archivosExtraMismoDoc++;
      continue;
    }
    vistosDoc.add(a.candidato.id);
    vinculables.push(a);
  }
  console.log(
    `Vinculables unicos: ${vinculables.length} (archivos extra para un doc ya elegido: ${archivosExtraMismoDoc})`,
  );
  const ambiguos = actionables.filter((a) => a.estado === 'ambiguo');
  const sinCoincidencia = actionables.filter((a) => a.estado === 'sin_coincidencia');

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'acervo-escaneo.json'), JSON.stringify(scan, null, 2));
  fs.writeFileSync(path.join(OUT, 'acervo-ambiguos.json'), JSON.stringify(ambiguos, null, 2));
  fs.writeFileSync(path.join(OUT, 'acervo-sin-coincidencia.json'), JSON.stringify(sinCoincidencia, null, 2));

  console.log('Muestra vinculables:');
  for (const a of vinculables.slice(0, 5)) {
    console.log('  ' + a.ruta + ' -> #' + a.candidato.id + ' ' + a.candidato.titulo);
  }
  console.log('Muestra ambiguos:');
  for (const a of ambiguos.slice(0, 3)) {
    console.log('  ' + a.ruta + ' -> ' + (a.candidatos || []).map((c) => c.id).join(','));
  }
  console.log('Muestra sin_coincidencia:');
  for (const a of sinCoincidencia.slice(0, 3)) {
    console.log('  ' + a.ruta + ' -> ' + (a.candidatos || []).map((c) => c.id).join(','));
  }
  if (scan.detalleInvalidos && scan.detalleInvalidos.length) {
    console.log('Invalidos (muestra):');
    for (const i of scan.detalleInvalidos.slice(0, 5)) {
      console.log('  ' + i.ruta + ' :: ' + i.errores.join(' | '));
    }
  }

  if (MODO === 'scan') {
    console.log('MODO=scan: no se vincula. Use SIARC_MODO=link para vincular.');
    return;
  }

  console.log(`Vinculando ${vinculables.length} rutas en lotes de ${LOTE}...`);
  let vinculados = 0;
  let ya = 0;
  let errores = 0;
  const errMap = new Map();
  for (let i = 0; i < vinculables.length; i += LOTE) {
    const grupo = vinculables
      .slice(i, i + LOTE)
      .map((a) => ({ ruta: a.ruta, id_documento: a.candidato.id }));
    const resp = await vincularAsignaciones(grupo, { id: 1 });
    vinculados += resp.vinculados || 0;
    for (const r of resp.resultados || []) {
      if (r.estado === 'ya_registrado') ya++;
      else if (r.estado === 'error') {
        errores++;
        const m = r.mensaje || 'error';
        errMap.set(m, (errMap.get(m) || 0) + 1);
      }
    }
    console.log(`  lote ${Math.floor(i / LOTE) + 1}: vinculados ${resp.vinculados} (acum ${vinculados})`);
  }
  console.log('RESULTADO_VINCULACION ' + JSON.stringify({ vinculados, ya_registrado: ya, errores }));
  if (errMap.size) {
    console.log('Top errores:');
    for (const [m, n] of top(errMap)) console.log(`  ${n}  ${m}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('FATAL', e);
    process.exit(1);
  });
