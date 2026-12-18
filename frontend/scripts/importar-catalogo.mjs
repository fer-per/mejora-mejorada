import fs from 'node:fs';
import path from 'node:path';
import { leerExcel, validarFila, camposParaEnvio } from '../src/features/ingesta/excel.js';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const API = process.env.SIARC_API || 'https://192.168.0.60';
const USUARIO = process.env.SIARC_USUARIO;
const CONTRASENA = process.env.SIARC_CONTRASENA;
const RUTA_EXCEL = process.env.SIARC_EXCEL;
const LIMITE = Number(process.env.SIARC_LIMITE || 0);
const LOTE = Number(process.env.SIARC_LOTE || 200);

if (!USUARIO || !CONTRASENA) {
  throw new Error('Defina las variables SIARC_USUARIO y SIARC_CONTRASENA.');
}
if (!RUTA_EXCEL) {
  throw new Error('Defina SIARC_EXCEL con la ruta del catálogo .xlsx.');
}

async function login() {
  const r = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ usuario: USUARIO, contrasena: CONTRASENA }),
  });
  if (!r.ok) throw new Error(`Login fallo ${r.status}: ${await r.text()}`);
  const setCookies = r.headers.getSetCookie
    ? r.headers.getSetCookie()
    : [r.headers.get('set-cookie')];
  const cookie = (setCookies || [])
    .filter(Boolean)
    .map((c) => c.split(';')[0])
    .find((c) => c.startsWith('siarc_sesion='));
  if (!cookie) throw new Error('No se obtuvo cookie siarc_sesion en el login.');
  return cookie.slice('siarc_sesion='.length);
}

async function api(token, ruta, opciones = {}) {
  const r = await fetch(`${API}${ruta}`, {
    ...opciones,
    headers: {
      Accept: 'application/json',
      ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...(opciones.headers || {}),
    },
  });
  const texto = await r.text();
  let datos;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = texto;
  }
  if (!r.ok) {
    throw new Error(`${ruta} ${r.status}: ${typeof datos === 'string' ? datos : JSON.stringify(datos)}`);
  }
  return datos;
}

function aFilaApi(validada) {
  const envio = { fila: validada.numeroFila, ...camposParaEnvio(validada) };
  const limpio = { fila: validada.numeroFila };
  for (const [clave, valor] of Object.entries(envio)) {
    if (clave === 'fila') continue;
    if (valor === '' || valor === null || valor === undefined) continue;
    if (Array.isArray(valor) && valor.length === 0) continue;
    limpio[clave] = valor;
  }
  return limpio;
}

async function main() {
  console.log(`API: ${API}`);
  console.log('Autenticando...');
  const token = await login();
  const catalogos = await api(token, '/api/catalogos');
  console.log(
    'Fondos:',
    (catalogos.fondos || []).map((f) => `${f.id}:${f.denominacion}`).join(' | ') || '(ninguno)',
  );
  const fondo = (catalogos.fondos || []).find(
    (f) => String(f.denominacion).toLowerCase() === 'fondo documental nro 7',
  );
  if (!fondo) throw new Error('No existe el fondo "Fondo documental Nro 7".');

  console.log('Leyendo Excel...');
  const buffer = fs.readFileSync(RUTA_EXCEL);
  const archivo = { name: path.basename(RUTA_EXCEL), arrayBuffer: async () => buffer };
  const leido = await leerExcel(archivo);
  console.log('Filas detectadas en el Excel:', leido.filas.length);

  const validas = [];
  const errores = new Map();
  let duplicadas = 0;
  for (const fila of leido.filas) {
    const v = validarFila(fila, catalogos, [], { exigirArchivo: false });
    if (v.omitida) {
      duplicadas += 1;
      continue;
    }
    if (v.errores.length) {
      for (const e of v.errores) errores.set(e, (errores.get(e) || 0) + 1);
      continue;
    }
    validas.push(v);
  }
  console.log(
    `Validas: ${validas.length} | Duplicadas en Excel: ${duplicadas} | Con error: ${leido.filas.length - validas.length - duplicadas}`,
  );
  if (errores.size) {
    console.log('Top errores de validacion:');
    [...errores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .forEach(([e, n]) => console.log(`  ${n}  ${e}`));
  }

  let lote = validas;
  if (LIMITE > 0) {
    lote = validas.slice(0, LIMITE);
    console.log(`MODO PRUEBA: se enviaran ${lote.length} filas.`);
  }

  let creados = 0;
  let omitidos = 0;
  let errsrv = 0;
  const detalleErr = new Map();
  for (let i = 0; i < lote.length; i += LOTE) {
    const grupo = lote.slice(i, i + LOTE);
    const filas = grupo.map(aFilaApi);
    const resp = await api(token, '/api/documentos/ingesta-masiva', {
      method: 'POST',
      body: JSON.stringify({ filas, sin_duplicados: true }),
    });
    creados += resp.creados || 0;
    omitidos += resp.omitidos || 0;
    errsrv += resp.errores || 0;
    if (resp.omitidos > 0) {
      throw new Error(
        `El servidor omitio ${resp.omitidos} filas: el flag sin_duplicados no esta activo. Abortando.`,
      );
    }
    for (const r of resp.resultados || []) {
      if (r.estado === 'error') {
        const m = r.mensaje || 'error';
        detalleErr.set(m, (detalleErr.get(m) || 0) + 1);
      }
    }
    console.log(
      `  lote ${Math.floor(i / LOTE) + 1}: total ${resp.total} creados ${resp.creados} omitidos ${resp.omitidos} errores ${resp.errores} (acum creados ${creados})`,
    );
  }

  console.log('== RESUMEN ==');
  console.log({ enviados: lote.length, creados, omitidos, errores: errsrv });
  if (detalleErr.size) {
    console.log('Errores del servidor:');
    [...detalleErr.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .forEach(([m, n]) => console.log(`  ${n}  ${m}`));
  }
}

main().catch((e) => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
