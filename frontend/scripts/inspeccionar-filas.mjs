import fs from 'node:fs';
import { leerExcel } from '../src/features/ingesta/excel.js';

const ruta = process.env.SIARC_EXCEL;
if (!ruta) {
  throw new Error('Defina SIARC_EXCEL con la ruta del catálogo .xlsx.');
}
const N = Number(process.env.N || 80);
const buffer = fs.readFileSync(ruta);
const leido = await leerExcel({ name: 'catalogo.xlsx', arrayBuffer: async () => buffer });
console.log('Total filas:', leido.filas.length);
for (const f of leido.filas.slice(0, N)) {
  const d = f.datos;
  const key = [d.protocolo, d.anio, d.registro, d.folios_rango || d.titulo].join('|');
  console.log(
    [
      f.numeroFila,
      `P=${d.protocolo}`,
      `A=${d.anio}`,
      `R=${d.registro}`,
      `F=${d.folios_rango}`,
      `T=${String(d.titulo).slice(0, 22)}`,
      `I=${(f.interesados || []).map((i) => i.nombre).join(', ').slice(0, 35)}`,
      f.duplicado ? 'DUP' : '',
      `KEY=${key}`,
    ].join(' \t'),
  );
}
