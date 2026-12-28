'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ_HARNESS, entornoTemporal, correr } = require('../helpers/entorno.cjs');

const SCRIPT = path.join(RAIZ_HARNESS, 'skills', 'uae-security', 'scripts', 'seleccionar-controles.cjs');
const E = entornoTemporal('uaeh-selector-');
process.on('exit', () => E.limpiar());
let numero = 0;

function preparar(estados = { pagos: 'SI', cuentas: 'NO', datos_sensibles: 'POR_DETERMINAR' }) {
  const dir = path.join(E.dir, 'caso-' + ++numero);
  const catalogo = path.join(dir, 'catalogo');
  fs.mkdirSync(catalogo, { recursive: true });
  const capacidades = path.join(dir, 'CAPACIDADES.json');
  fs.writeFileSync(capacidades, JSON.stringify({ huella: 'abc', lenguajes: ['javascript'], capacidades: Object.fromEntries(Object.entries(estados).map(([k, estado]) => [k, { estado }])) }));
  const indice = { version_catalogo: 1, controles: [
    { id: 'CTRL-01', titulo: 'Siempre', prioridad: 'P0', siempre: true, capacidades: [], pruebas: ['T-01'], archivo: 'comun.md' },
    { id: 'CTRL-02', titulo: 'Pagos', prioridad: 'P0/P1', siempre: false, capacidades: ['pagos'], pruebas: ['T-02'], archivo: 'comun.md' },
    { id: 'CTRL-03', titulo: 'Cuentas', prioridad: 'P1', siempre: false, capacidades: ['cuentas'], pruebas: ['T-03'], archivo: 'cuentas.md' },
    { id: 'CTRL-04', titulo: 'Duda', prioridad: 'P2', siempre: false, capacidades: ['cuentas', 'datos_sensibles'], pruebas: ['T-04'], archivo: 'duda.md' },
  ], perfiles: [{ id: 'JS', titulo: 'JavaScript', capacidades: [], lenguajes: ['javascript'], archivo: 'javascript.md' }] };
  const pruebas = { pruebas: ['T-01', 'T-02', 'T-03', 'T-04'].map((id) => ({ id, caso: id, resultado: 'OK' })) };
  for (const nombre of ['comun.md', 'cuentas.md', 'duda.md', 'javascript.md']) fs.writeFileSync(path.join(catalogo, nombre), nombre + '\n');
  const guardar = () => { fs.writeFileSync(path.join(catalogo, 'indice.json'), JSON.stringify(indice)); fs.writeFileSync(path.join(catalogo, 'pruebas.json'), JSON.stringify(pruebas)); };
  guardar();
  const ejecutar = () => correr(SCRIPT, ['--capacidades', capacidades, '--catalogo', catalogo, '--json'], { env: E.env });
  return { dir, catalogo, capacidades, indice, pruebas, guardar, ejecutar };
}

test('siempre, SI, NO y mezcla NO con POR_DETERMINAR', () => {
  const c = preparar();
  const r = c.ejecutar();
  assert.equal(r.status, 3, r.stderr);
  const j = r.json();
  assert.deepEqual(j.controles.map((x) => x.estado), ['APLICA', 'APLICA', 'NO_APLICA_CON_EVIDENCIA', 'POR_DETERMINAR']);
  assert.match(j.controles[2].motivo, /cuentas/);
  assert.deepEqual(j.por_resolver, ['datos_sensibles']);
  assert.deepEqual(j.archivos_a_cargar, ['comun.md', 'duda.md', 'javascript.md']);
  assert.deepEqual(j.pruebas.map((p) => p.id), ['T-01', 'T-02', 'T-04']);
  assert.equal(j.resumen.fraccion_aplicable, 0.75);
  assert.ok(j.ahorro.caracteres_a_cargar < j.ahorro.caracteres_catalogo);
});

test('capacidad desconocida queda por determinar y se carga', () => {
  const c = preparar();
  c.indice.controles[3].capacidades = ['capacidad_futura'];
  c.guardar();
  const r = c.ejecutar();
  assert.equal(r.status, 3, r.stderr);
  assert.deepEqual(r.json().por_resolver, ['capacidad_futura']);
  assert.equal(r.json().controles[3].estado, 'POR_DETERMINAR');
});

test('sin dudas pendientes devuelve 0', () => {
  const c = preparar({ pagos: 'SI', cuentas: 'NO', datos_sensibles: 'NO' });
  const r = c.ejecutar();
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.json().por_resolver, []);
});

test('catálogo real: el perfil Node/Express depende de api_servidor, no del lenguaje', () => {
  const cargados = (api_servidor) => {
    const c = preparar({ api_servidor });
    return correr(SCRIPT, ['--capacidades', c.capacidades, '--json'], { env: E.env }).json().archivos_a_cargar;
  };
  assert.ok(!cargados('NO').includes('perfil-node-express.md'));
  assert.ok(cargados('POR_DETERMINAR').includes('perfil-node-express.md'));
  assert.ok(cargados('SI').includes('perfil-node-express.md'));
});

test('archivo con .., índice incompleto y control vacío son errores de catálogo', () => {
  const c = preparar();
  c.indice.controles[0].archivo = '../fuera.md';
  c.guardar();
  assert.equal(c.ejecutar().status, 2);
  c.indice.controles[0].archivo = 'comun.md';
  delete c.indice.controles;
  c.guardar();
  assert.equal(c.ejecutar().status, 2);
  c.indice.controles = [{ id: 'CTRL-09', titulo: 'Vacío', prioridad: 'P1', siempre: false, capacidades: [], pruebas: [], archivo: 'comun.md' }];
  c.guardar();
  const r = c.ejecutar();
  assert.equal(r.status, 2);
  assert.match(r.stderr, /control inválido/);
});
