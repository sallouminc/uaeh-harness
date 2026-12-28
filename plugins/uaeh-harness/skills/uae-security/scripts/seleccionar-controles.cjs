#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function argumentos(argv) {
  const a = { capacidades: null, catalogo: path.resolve(__dirname, '..', 'controles'), salida: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--json') a.json = true;
    else if (['--capacidades', '--catalogo', '--salida'].includes(argv[i]) && argv[i + 1]) a[argv[i].slice(2)] = path.resolve(argv[++i]);
    else throw new Error('Uso: node seleccionar-controles.cjs --capacidades <CAPACIDADES.json> [--catalogo <carpeta>] [--salida <archivo.json>] [--json]');
  }
  if (!a.capacidades) throw new Error('Falta --capacidades');
  return a;
}

function leerJson(ruta) {
  try { return JSON.parse(fs.readFileSync(ruta, 'utf8')); }
  catch (e) { throw new Error('No se pudo leer JSON ' + ruta + ': ' + e.message); }
}

function archivoSeguro(catalogo, nombre) {
  if (typeof nombre !== 'string' || !nombre.endsWith('.md') || path.isAbsolute(nombre) || /^[A-Za-z]:/.test(nombre) || nombre.split(/[\\/]/).includes('..') || nombre.includes('\\')) throw new Error('archivo inválido en catálogo: ' + nombre);
  const ruta = path.resolve(catalogo, nombre);
  if (!ruta.startsWith(path.resolve(catalogo) + path.sep) || !fs.existsSync(ruta) || !fs.statSync(ruta).isFile() || !fs.realpathSync(ruta).startsWith(fs.realpathSync(catalogo) + path.sep)) throw new Error('archivo inexistente o fuera del catálogo: ' + nombre);
  return ruta;
}

function catalogoValido(catalogo) {
  const indice = leerJson(path.join(catalogo, 'indice.json'));
  const pruebas = leerJson(path.join(catalogo, 'pruebas.json'));
  if (!Number.isInteger(indice.version_catalogo) || !Array.isArray(indice.controles) || !Array.isArray(indice.perfiles)) throw new Error('indice.json requiere version_catalogo, controles y perfiles');
  if (!Array.isArray(pruebas.pruebas)) throw new Error('pruebas.json requiere pruebas');
  const ids = new Set();
  const idsPrueba = new Set();
  for (const p of pruebas.pruebas) {
    if (!p || !/^T-\d+$/.test(p.id) || typeof p.caso !== 'string' || typeof p.resultado !== 'string' || idsPrueba.has(p.id)) throw new Error('prueba inválida o duplicada en pruebas.json');
    idsPrueba.add(p.id);
  }
  for (const c of indice.controles) {
    if (!c || !/^CTRL-\d+$/.test(c.id) || ids.has(c.id) || typeof c.titulo !== 'string' || !/^P[012](?:\/P[012])*$/.test(c.prioridad) || typeof c.siempre !== 'boolean' || !Array.isArray(c.capacidades) || !c.capacidades.every((x) => typeof x === 'string') || !Array.isArray(c.pruebas) || !c.pruebas.every((x) => idsPrueba.has(x)) || (!c.siempre && !c.capacidades.length)) throw new Error('control inválido en indice.json: ' + (c && c.id));
    archivoSeguro(catalogo, c.archivo);
    ids.add(c.id);
  }
  for (const p of indice.perfiles) {
    if (!p || typeof p.id !== 'string' || typeof p.titulo !== 'string' || !Array.isArray(p.capacidades) || !p.capacidades.every((x) => typeof x === 'string') || !Array.isArray(p.lenguajes) || !p.lenguajes.every((x) => typeof x === 'string')) throw new Error('perfil inválido en indice.json');
    archivoSeguro(catalogo, p.archivo);
  }
  return { indice, pruebas: pruebas.pruebas };
}

function seleccionar(a) {
  const censo = leerJson(a.capacidades);
  if (!censo || typeof censo.huella !== 'string' || !censo.capacidades || typeof censo.capacidades !== 'object' || !Array.isArray(censo.lenguajes)) throw new Error('CAPACIDADES.json inválido');
  const { indice, pruebas } = catalogoValido(a.catalogo);
  const estado = (clave) => ['SI', 'NO', 'POR_DETERMINAR'].includes(censo.capacidades[clave]?.estado) ? censo.capacidades[clave].estado : 'POR_DETERMINAR';
  const porResolver = new Set();
  const archivos = new Set();
  const pruebasActivas = new Map();
  const controles = indice.controles.map((c) => {
    const si = c.capacidades.filter((x) => estado(x) === 'SI');
    const no = c.capacidades.filter((x) => estado(x) === 'NO');
    const dudas = c.capacidades.filter((x) => estado(x) === 'POR_DETERMINAR');
    let resultado;
    let motivo;
    if (c.siempre) { resultado = 'APLICA'; motivo = 'Control obligatorio'; }
    else if (si.length) { resultado = 'APLICA'; motivo = 'Capacidades presentes: ' + si.join(', '); }
    else if (!dudas.length) { resultado = 'NO_APLICA_CON_EVIDENCIA'; motivo = 'Buscadas y no halladas: ' + no.join(', '); }
    else { resultado = 'POR_DETERMINAR'; motivo = 'Falta resolver: ' + dudas.join(', '); dudas.forEach((x) => porResolver.add(x)); }
    if (resultado !== 'NO_APLICA_CON_EVIDENCIA') {
      archivos.add(c.archivo);
      for (const id of c.pruebas) {
        if (!pruebasActivas.has(id)) pruebasActivas.set(id, []);
        pruebasActivas.get(id).push(c.id);
      }
    }
    return { id: c.id, titulo: c.titulo, prioridad: c.prioridad, estado: resultado, motivo, pruebas: c.pruebas, archivo: c.archivo };
  });
  // Desconocido nunca equivale a no aplica.
  for (const p of indice.perfiles) if (p.capacidades.some((x) => estado(x) !== 'NO')|| p.lenguajes.some((x) => censo.lenguajes.includes(x))) archivos.add(p.archivo);
  const total = controles.length;
  const aplica = controles.filter((c) => c.estado === 'APLICA').length;
  const por_determinar = controles.filter((c) => c.estado === 'POR_DETERMINAR').length;
  const archivos_a_cargar = [...archivos];
  const caracteres_catalogo = [...new Set([...indice.controles.map((c) => c.archivo), ...indice.perfiles.map((p) => p.archivo)])].reduce((n, f) => n + fs.readFileSync(archivoSeguro(a.catalogo, f), 'utf8').length, 0);
  const caracteres_a_cargar = archivos_a_cargar.reduce((n, f) => n + fs.readFileSync(archivoSeguro(a.catalogo, f), 'utf8').length, 0);
  const salida = {
    huella_capacidades: censo.huella,
    version_catalogo: indice.version_catalogo,
    resumen: { total, aplica, no_aplica: total - aplica - por_determinar, por_determinar, fraccion_aplicable: total ? Number(((aplica + por_determinar) / total).toFixed(2)) : 0 },
    controles,
    por_resolver: [...porResolver].sort(),
    archivos_a_cargar,
    pruebas: pruebas.filter((p) => pruebasActivas.has(p.id)).map((p) => ({ ...p, controles: pruebasActivas.get(p.id) })),
    ahorro: { caracteres_catalogo, caracteres_a_cargar },
  };
  if (a.salida) { fs.mkdirSync(path.dirname(a.salida), { recursive: true }); fs.writeFileSync(a.salida, JSON.stringify(salida, null, 2) + '\n'); }
  return salida;
}

function main() {
  try {
    const a = argumentos(process.argv.slice(2));
    const resultado = seleccionar(a);
    if (a.json) console.log(JSON.stringify(resultado));
    else {
      const r = resultado.resumen;
      console.log(`Controles: ${r.total}; aplican ${r.aplica}; no aplican ${r.no_aplica}; por determinar ${r.por_determinar}; fracción ${r.fraccion_aplicable}`);
      if (resultado.por_resolver.length) console.log(`Por resolver: ${resultado.por_resolver.join(', ')}. Ejemplo: node censo-capacidades.cjs <repo> --fijar ${resultado.por_resolver[0]}=SI --evidencia "motivo"`);
      for (const c of resultado.controles.filter((x) => x.estado === 'NO_APLICA_CON_EVIDENCIA')) console.log(`${c.id} NO_APLICA_CON_EVIDENCIA: ${c.motivo}`);
    }
    process.exitCode = resultado.por_resolver.length ? 3 : 0;
  } catch (e) { console.error('ERROR: ' + e.message); process.exitCode = 2; }
}

if (require.main === module) main();
module.exports = { argumentos, seleccionar, catalogoValido };
