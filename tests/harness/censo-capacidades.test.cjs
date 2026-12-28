'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ_HARNESS, entornoTemporal, correr } = require('../helpers/entorno.cjs');

const SCRIPT = path.join(RAIZ_HARNESS, 'skills', 'uae-security', 'scripts', 'censo-capacidades.cjs');
const E = entornoTemporal('uaeh-censo-');
process.on('exit', () => E.limpiar());
let numero = 0;

function repo() { const r = path.join(E.dir, 'repo-' + ++numero); fs.mkdirSync(r); return r; }
function escribir(r, nombre, contenido) { const p = path.join(r, nombre); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, contenido); }
function ejecutar(r, extra = []) { return correr(SCRIPT, [r, ...extra], { env: E.env }); }
function datos(r) { return JSON.parse(fs.readFileSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), 'utf8')); }

test('repo vacío: detectables NO y no detectables POR_DETERMINAR', () => {
  const r = repo();
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  const j = datos(r);
  assert.equal(j.recorrido, 'COMPLETO');
  assert.equal(j.capacidades.pagos.estado, 'NO');
  assert.equal(j.capacidades.datos_sensibles.estado, 'POR_DETERMINAR');
  assert.equal(Object.values(j.capacidades).filter((c) => c.estado === 'NO').length, 14);
  assert.ok(salida.stdout.trim().split('\n').length <= 25);
});

test('manifiesto y CI aportan evidencia; node_modules se ignora', () => {
  const r = repo();
  escribir(r, 'package.json', JSON.stringify({ dependencies: { stripe: '^1', express: '^1' } }));
  escribir(r, '.github/workflows/ci.yml', 'name: ci\n');
  escribir(r, 'node_modules/otro/package.json', JSON.stringify({ dependencies: { firebase: '^1' } }));
  assert.equal(ejecutar(r).status, 0);
  const j = datos(r);
  for (const clave of ['pagos', 'api_servidor', 'ci_cd']) {
    assert.equal(j.capacidades[clave].estado, 'SI', clave);
    assert.ok(j.capacidades[clave].evidencia[0].ruta);
  }
  assert.equal(j.capacidades.firebase.estado, 'NO');
});

test('pubspec con flutter activa móvil', () => {
  const r = repo();
  escribir(r, 'app/pubspec.yaml', 'name: ejemplo\ndependencies:\n  flutter:\n    sdk: flutter\n');
  assert.equal(ejecutar(r).status, 0);
  assert.equal(datos(r).capacidades.movil.estado, 'SI');
  assert.deepEqual(datos(r).lenguajes, []);
});

test('manual gana, persiste y una huella idéntica no reescribe', () => {
  const r = repo();
  escribir(r, 'package.json', JSON.stringify({ dependencies: { stripe: '^1' } }));
  assert.equal(ejecutar(r).status, 0);
  const fijar = ejecutar(r, ['--fijar', 'pagos=NO', '--evidencia', 'confirmación humana']);
  assert.equal(fijar.status, 0, fijar.stderr);
  const antes = fs.readFileSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), 'utf8');
  const mtime = fs.statSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json')).mtimeMs;
  const nuevo = ejecutar(r);
  assert.equal(nuevo.status, 0);
  assert.match(nuevo.stdout, /SIN_CAMBIOS/);
  assert.equal(fs.statSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json')).mtimeMs, mtime);
  assert.equal(fs.readFileSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), 'utf8'), antes);
  assert.equal(datos(r).capacidades.pagos.estado, 'NO');
  assert.deepEqual(datos(r).manual.pagos, { estado: 'NO', evidencia: 'confirmación humana', fecha: datos(r).manual.pagos.fecha });
});

test('cambiar manifiesto cambia huella', () => {
  const r = repo();
  escribir(r, 'package.json', '{"dependencies":{}}\n');
  assert.equal(ejecutar(r).status, 0);
  const primera = datos(r).huella;
  escribir(r, 'package.json', '{"dependencies":{"express":"1"}}\n');
  assert.equal(ejecutar(r).status, 0);
  assert.notEqual(datos(r).huella, primera);
  assert.equal(datos(r).capacidades.api_servidor.estado, 'SI');
});

test('la huella incluye archivos marcador aunque superen cinco evidencias', () => {
  const r = repo();
  for (let i = 0; i < 6; i++) escribir(r, 'pagina-' + i + '.html', '<p>uno</p>\n');
  assert.equal(ejecutar(r).status, 0);
  const primera = datos(r).huella;
  assert.equal(datos(r).capacidades.web_frontend.evidencia.length, 5);
  escribir(r, 'pagina-5.html', '<p>dos</p>\n');
  assert.equal(ejecutar(r).status, 0);
  assert.notEqual(datos(r).huella, primera);
});

test('tope de archivos: recorrido PARCIAL y ningún NO', () => {
  const r = repo();
  const d = path.join(r, 'muchos');
  fs.mkdirSync(d);
  for (let i = 0; i <= 20000; i++) fs.writeFileSync(path.join(d, String(i).padStart(5, '0') + '.txt'), '');
  assert.equal(ejecutar(r).status, 0);
  const j = datos(r);
  assert.equal(j.recorrido, 'PARCIAL');
  assert.ok(Object.values(j.capacidades).every((c) => c.estado !== 'NO'));
});

function censo(r) {
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  return datos(r);
}
const COBRO = "await fetch('https://api.stripe.com/v1/charges');\n";

test('pasarela por HTTP sin SDK: pagos SI por contenido', () => {
  const r = repo();
  escribir(r, 'package.json', '{"dependencies":{}}\n');
  escribir(r, 'src/cobro.ts', COBRO);
  const j = censo(r);
  assert.equal(j.version_censo, 3);
  assert.equal(j.capacidades.pagos.estado, 'SI');
  assert.equal(j.capacidades.pagos.evidencia[0].ruta, 'src/cobro.ts');
  assert.match(j.capacidades.pagos.evidencia[0].marcador, /^contenido:/);
});

test('documentación y pruebas no aportan marcadores de contenido', () => {
  const r = repo();
  escribir(r, 'package.json', '{"dependencies":{}}\n');
  escribir(r, 'docs/guia.md', COBRO);
  escribir(r, 'src/cobro.test.ts', COBRO);
  escribir(r, 'scripts/cobro.ts', COBRO);
  assert.equal(censo(r).capacidades.pagos.estado, 'NO');
});

test('ruta webhook cuenta en producto y no bajo output/', () => {
  const r = repo();
  escribir(r, 'src/app/api/webhook/route.ts', 'export {};\n');
  assert.equal(censo(r).capacidades.webhooks_colas.estado, 'SI');
  const s = repo();
  escribir(s, 'package.json', '{}\n');
  escribir(s, 'output/src/app/api/webhook/route.ts', 'export {};\n');
  assert.equal(censo(s).capacidades.webhooks_colas.estado, 'NO');
});

test('código de más de 512 KB: PARCIAL y ningún NO', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  escribir(r, 'src/grande.js', '// ' + 'a'.repeat(513 * 1024));
  const j = censo(r);
  assert.equal(j.recorrido, 'PARCIAL');
  assert.ok(Object.values(j.capacidades).every((c) => c.estado !== 'NO'));
});

test('sin manifiesto ni código legible no hay NO', () => {
  const r = repo();
  escribir(r, 'LEEME.md', 'hola\n');
  const j = censo(r);
  assert.equal(j.capacidades.pagos.estado, 'POR_DETERMINAR');
  assert.ok(Object.values(j.capacidades).every((c) => c.estado !== 'NO'));
});

test('un repo que deja de estar vacío no conserva los NO anteriores', () => {
  const r = repo();
  assert.equal(censo(r).capacidades.pagos.estado, 'NO');
  escribir(r, 'LEEME.md', 'hola\n');
  assert.equal(censo(r).capacidades.pagos.estado, 'POR_DETERMINAR');
});

test('html y sql en output/ no cuentan', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  escribir(r, 'output/reporte.html', '<p>x</p>\n');
  escribir(r, 'output/volcado.sql', 'select 1;\n');
  escribir(r, 'output/migrations/1.txt', 'x\n');
  const j = censo(r);
  assert.equal(j.capacidades.web_frontend.estado, 'NO');
  assert.equal(j.capacidades.base_datos_sql.estado, 'NO');
});

test('el manifiesto es la primera evidencia, también en consola', () => {
  const r = repo();
  for (let i = 0; i < 6; i++) escribir(r, 'a/cobro-' + i + '.ts', COBRO);
  escribir(r, 'z/package.json', JSON.stringify({ dependencies: { stripe: '^1' } }));
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  assert.match(salida.stdout, /^SI {2}pagos {2}z\/package\.json$/m);
  const evidencia = datos(r).capacidades.pagos.evidencia;
  assert.equal(evidencia[0].ruta, 'z/package.json');
  assert.equal(evidencia.length, 5);
});

test('un censo de versión 1 con la misma huella se recalcula', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  const j = censo(r);
  fs.writeFileSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), JSON.stringify({ ...j, version_censo: 1 }));
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  assert.doesNotMatch(salida.stdout, /SIN_CAMBIOS/);
  assert.equal(datos(r).version_censo, 3);
});

test('un censo de versión 2 con la misma huella se recalcula', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  const j = censo(r);
  fs.writeFileSync(path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), JSON.stringify({ ...j, version_censo: 2 }));
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  assert.doesNotMatch(salida.stdout, /SIN_CAMBIOS/);
  assert.equal(datos(r).version_censo, 3);
});

test('salida de red: nunca SI automático; solo --fijar la confirma', () => {
  const r = repo();
  escribir(r, 'src/sitio.js', "await fetch('https://ejemplo.invalid');\n");
  const sinServidor = censo(r).capacidades.salida_red_servidor;
  assert.equal(sinServidor.estado, 'POR_DETERMINAR');
  assert.equal(sinServidor.origen, 'indicio');
  const s = repo();
  escribir(s, 'package.json', JSON.stringify({ dependencies: { express: '^1' } }));
  escribir(s, 'src/servidor.ts', "await fetch('https://ejemplo.invalid');\n");
  const conServidor = censo(s).capacidades.salida_red_servidor;
  assert.equal(conServidor.estado, 'POR_DETERMINAR');
  assert.equal(conServidor.origen, 'indicio');
  assert.equal(ejecutar(s, ['--fijar', 'salida_red_servidor=SI', '--evidencia', 'revisado']).status, 0);
  assert.equal(datos(s).capacidades.salida_red_servidor.estado, 'SI');
  const t = repo();
  escribir(t, 'src/servidor.ts', 'export {};\n');
  const sinRed = censo(t).capacidades.salida_red_servidor;
  assert.equal(sinRed.estado, 'POR_DETERMINAR');
  assert.equal(sinRed.origen, 'no_detectable');
});

test('palabra genérica en el navegador: indicio con candidato, nunca SI', () => {
  const r = repo();
  escribir(r, 'src/fx/animacion.js', "sessionStorage.setItem('vista', '1');\n");
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  const cuentas = datos(r).capacidades.cuentas;
  assert.equal(cuentas.estado, 'POR_DETERMINAR');
  assert.equal(cuentas.origen, 'indicio');
  assert.deepEqual(cuentas.evidencia, [{ ruta: 'src/fx/animacion.js', marcador: 'contenido:session' }]);
  assert.match(salida.stdout, /^Por confirmar \(una sola vez\):$/m);
  assert.match(salida.stdout, /^cuentas {2}src\/fx\/animacion\.js$/m);
  assert.match(salida.stdout, /--fijar cuentas=NO/);
  assert.ok(salida.stdout.trim().split('\n').length <= 40);
});

test('una dependencia de autenticación da SI aunque haya indicios', () => {
  const r = repo();
  escribir(r, 'package.json', JSON.stringify({ dependencies: { 'next-auth': '^4' } }));
  escribir(r, 'src/fx/animacion.js', "const session = 1;\n");
  const cuentas = censo(r).capacidades.cuentas;
  assert.equal(cuentas.estado, 'SI');
  assert.equal(cuentas.origen, 'detectado');
});

test('la palabra de una pasarela en un comentario es solo indicio', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  escribir(r, 'src/nota.ts', '// pendiente: stripe\n');
  const pagos = censo(r).capacidades.pagos;
  assert.equal(pagos.estado, 'POR_DETERMINAR');
  assert.equal(pagos.origen, 'indicio');
});

test('manifiesto y código sin marcador ni indicio: pagos NO', () => {
  const r = repo();
  escribir(r, 'package.json', '{}\n');
  escribir(r, 'src/util.ts', 'export const suma = (a, b) => a + b;\n');
  assert.equal(censo(r).capacidades.pagos.estado, 'NO');
});

test('una respuesta manual gana al indicio y sobrevive a otra corrida', () => {
  const r = repo();
  escribir(r, 'src/fx/animacion.js', "const session = 1;\n");
  assert.equal(censo(r).capacidades.cuentas.origen, 'indicio');
  const fijar = ejecutar(r, ['--fijar', 'cuentas=NO', '--evidencia', 'solo animación']);
  assert.equal(fijar.status, 0, fijar.stderr);
  const cuentas = censo(r).capacidades.cuentas;
  assert.equal(cuentas.estado, 'NO');
  assert.equal(cuentas.origen, 'manual');
});

// Junction en Windows (sin privilegios). Devuelve false solo si la plataforma no deja crear el enlace.
function enlazar(t, destino, enlace, tipo) {
  try { fs.symlinkSync(destino, enlace, process.platform === 'win32' ? tipo : null); return true; }
  catch (e) {
    if (!['EPERM', 'EACCES'].includes(e.code) || (process.env.UAEH_CI === '1' && process.platform === 'linux')) throw e;
    t.skip('la plataforma no permite crear enlaces sin privilegios: ' + e.code);
    return false;
  }
}

test('docs/harness enlazado a una carpeta externa: salida 2 y nada escrito fuera', (t) => {
  const r = repo();
  const fuera = repo();
  fs.mkdirSync(path.join(r, 'docs'));
  if (!enlazar(t, fuera, path.join(r, 'docs', 'harness'), 'junction')) return;
  for (const extra of [[], ['--salida', path.join(r, 'docs', 'harness', 'otro.json')]]) {
    const salida = ejecutar(r, extra);
    assert.equal(salida.status, 2, salida.stdout);
    assert.match(salida.stderr, /enlace simbólico/);
  }
  assert.deepEqual(fs.readdirSync(fuera), []);
});

test('archivo de salida enlazado: salida 2 y el destino intacto', (t) => {
  const r = repo();
  const destino = path.join(repo(), 'ajeno.json');
  fs.writeFileSync(destino, '{}\n');
  fs.mkdirSync(path.join(r, 'docs', 'harness'), { recursive: true });
  if (!enlazar(t, destino, path.join(r, 'docs', 'harness', 'CAPACIDADES.json'), 'file')) return;
  const salida = ejecutar(r);
  assert.equal(salida.status, 2, salida.stdout);
  assert.match(salida.stderr, /enlace simbólico/);
  assert.equal(fs.readFileSync(destino, 'utf8'), '{}\n');
});

test('el recorrido no sigue enlaces hacia fuera del repo', (t) => {
  const r = repo();
  const fuera = repo();
  escribir(fuera, 'package.json', JSON.stringify({ dependencies: { stripe: '^1' } }));
  escribir(r, 'package.json', '{}\n');
  if (!enlazar(t, fuera, path.join(r, 'externo'), 'junction')) return;
  assert.equal(censo(r).capacidades.pagos.estado, 'NO');
});

const MANIFIESTOS = [
  ['requirements.txt', 'fastapi[standard]\n', 'api_servidor'],
  ['requirements.txt', 'fastapi==0.1\r\n', 'api_servidor'],
  ['requirements.txt', 'fastapi>=0.1 ; python_version >= "3.9"\n', 'api_servidor'],
  ['requirements.txt', 'fastapi ; python_version >= "3.9"\n', 'api_servidor'],
  ['requirements.txt', 'FastAPI  # servidor\n', 'api_servidor'],
  ['requirements.txt', '-e git+https://ejemplo.invalid/x.git#egg=fastapi\n', 'api_servidor'],
  ['requirements.txt', 'fastapi @ https://ejemplo.invalid/fastapi.tar.gz\n', 'api_servidor'],
  ['requirements.txt', 'firebase_admin\n', 'firebase'],
  ['pyproject.toml', '[project]\ndependencies = ["fastapi>=0.1"]\n', 'api_servidor'],
  ['pyproject.toml', '[project]\ndependencies = [\n  "fastapi ; python_version >= \'3.9\'",\n]\n', 'api_servidor'],
  ['pyproject.toml', '[tool.poetry.dependencies]\nfastapi = "^0.1"\n', 'api_servidor'],
  ['pyproject.toml', '[tool.poetry.dependencies]\nfastapi = { version = "^0.1", extras = ["all"] }\n', 'api_servidor'],
  ['pyproject.toml', '[tool.poetry.group.dev.dependencies]\nFastAPI = "*"\n', 'api_servidor'],
  ['pyproject.toml', '[tool.poetry.dependencies.fastapi]\nversion = "^0.1"\n', 'api_servidor'],
  ['go.mod', 'module ejemplo\n\nrequire github.com/gin-gonic/gin v1.9.1\n', 'api_servidor'],
  ['go.mod', 'module ejemplo\n\nrequire (\n\tgithub.com/ejemplo/gin/v2 v2.0.0\n)\n', 'api_servidor'],
  ['Gemfile', "gem('stripe')\n", 'pagos'],
  ['build.gradle', "implementation 'com.ejemplo:stripe'\n", 'pagos'],
  ['build.gradle.kts', 'implementation("com.ejemplo:stripe:$stripeVersion")\n', 'pagos'],
  ['build.gradle', "implementation group: 'com.ejemplo', name: 'stripe', version: '1.0'\n", 'pagos'],
  ['pubspec.yaml', 'dependencies:\n  stripe: any\n', 'pagos'],
  ['pubspec.yaml', 'dependencies:\n  stripe: ">=1.0.0 <2.0.0"\n', 'pagos'],
  ['pubspec.yaml', 'dependencies:\n  stripe: # sin versión\n', 'pagos'],
];

MANIFIESTOS.forEach(([nombre, contenido, clave]) => {
  test(`dependencia en ${nombre}: ${JSON.stringify(contenido)}`, () => {
    const r = repo();
    escribir(r, nombre, contenido);
    const capacidad = censo(r).capacidades[clave];
    assert.equal(capacidad.estado, 'SI');
    assert.equal(capacidad.evidencia[0].ruta, nombre);
  });
});

test('webhook, cron o worker en el nombre, también en scripts/ y tools/: nunca NO', () => {
  for (const ruta of ['scripts/worker.js', 'tools/cron.sh', 'scripts/webhook.py']) {
    const r = repo();
    escribir(r, 'package.json', '{}\n');
    escribir(r, ruta, '\n');
    const c = censo(r).capacidades.webhooks_colas;
    assert.equal(c.estado, 'POR_DETERMINAR', ruta);
    assert.equal(c.origen, 'indicio', ruta);
  }
  const s = repo();
  escribir(s, 'package.json', '{}\n');
  for (const ruta of ['docs/worker.js', 'tests/cron.js', 'output/webhook.js', 'scripts/worker.test.js', 'scripts/worker.md']) escribir(s, ruta, '\n');
  assert.equal(censo(s).capacidades.webhooks_colas.estado, 'NO');
});

test('un lenguaje nuevo sin marcadores cambia la huella', () => {
  const r = repo();
  assert.deepEqual(censo(r).lenguajes, []);
  escribir(r, 'main.py', 'x = 1\n');
  const salida = ejecutar(r);
  assert.equal(salida.status, 0, salida.stderr);
  assert.doesNotMatch(salida.stdout, /SIN_CAMBIOS/);
  assert.deepEqual(datos(r).lenguajes, ['python']);
});

test('salida de red: los candidatos fuera de public, static y assets van primero', () => {
  const r = repo();
  for (const carpeta of ['public', 'static', 'assets']) escribir(r, carpeta + '/a.js', "await fetch('/x');\n");
  escribir(r, 'zz/servidor.js', "await fetch('/x');\n");
  assert.equal(censo(r).capacidades.salida_red_servidor.evidencia[0].ruta, 'zz/servidor.js');
});

test('--fijar sin evidencia termina con código 2', () => {
  const r = repo();
  const salida = ejecutar(r, ['--fijar', 'pagos=SI']);
  assert.equal(salida.status, 2);
  assert.match(salida.stderr, /--evidencia/);
});
