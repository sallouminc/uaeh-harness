'use strict';
// Catálogo de controles de uae-security: se lee el REAL del repo (solo lectura), no una copia.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '../../plugins/uaeh-harness/skills/uae-security/controles');
const leer = (nombre) => fs.readFileSync(path.join(DIR, nombre), 'utf8');
const indice = JSON.parse(leer('indice.json'));
const { pruebas } = JSON.parse(leer('pruebas.json'));

const VOCABULARIO = new Set([
  'web_frontend', 'api_servidor', 'cuentas', 'base_datos_sql', 'firebase', 'archivos', 'pagos', 'webhooks_colas', 'ia',
  'ia_rag_herramientas', 'movil', 'escritorio_extension', 'ci_cd', 'contenedores_iac', 'datos_sensibles',
  'multi_organizacion', 'reservas_saldos', 'salida_red_servidor', 'servicios_compartidos', 'proyecto_retirado',
  'conversaciones_ia',
]);
const numerados = (prefijo, total) => Array.from({ length: total }, (_, i) => `${prefijo}-${String(i + 1).padStart(2, '0')}`);
const esNombreSuelto = (nombre) => typeof nombre === 'string' && nombre.endsWith('.md') && path.basename(nombre) === nombre;

test('43 controles CTRL-01…CTRL-43 sin huecos ni repetidos', () => {
  assert.strictEqual(indice.version_catalogo, 1);
  assert.deepStrictEqual(indice.controles.map((c) => c.id).sort(), numerados('CTRL', 43));
});

test('cada control está escrito en el archivo que declara', () => {
  for (const c of indice.controles) {
    assert.ok(esNombreSuelto(c.archivo), `${c.id}: archivo inválido`);
    assert.ok(leer(c.archivo).split('\n').some((l) => l.startsWith(`## ${c.id} —`)), `${c.id} no está en ${c.archivo}`);
    assert.ok(c.titulo, `${c.id} sin título`);
    assert.match(c.prioridad, /^P[012](\/P[012])*$/, c.id);
  }
});

test('siempre o capacidades, nunca ambos ni ninguno, y solo del vocabulario', () => {
  for (const c of indice.controles) {
    assert.strictEqual(typeof c.siempre, 'boolean', c.id);
    assert.strictEqual(c.siempre, c.capacidades.length === 0, `${c.id}: siempre xor capacidades`);
    for (const cap of c.capacidades) assert.ok(VOCABULARIO.has(cap), `${c.id}: capacidad desconocida ${cap}`);
  }
});

test('54 pruebas, todas referenciadas y ninguna referencia colgante', () => {
  const ids = pruebas.map((p) => p.id);
  assert.deepStrictEqual([...ids].sort(), numerados('T', 54));
  for (const p of pruebas) assert.ok(p.caso && p.resultado, `${p.id} incompleta`);
  const citadas = new Set(indice.controles.flatMap((c) => c.pruebas));
  for (const t of citadas) assert.ok(ids.includes(t), `${t} citada y no existe`);
  for (const t of ids) assert.ok(citadas.has(t), `${t} sin ningún control`);
});

test('ningún archivo usa SEC-NN (reservado a hallazgos) y ningún .md pasa de 16 000 caracteres', () => {
  for (const nombre of fs.readdirSync(DIR)) {
    const texto = leer(nombre);
    assert.doesNotMatch(texto, /SEC-\d\d/, nombre);
    if (nombre.endsWith('.md')) assert.ok(texto.length <= 16000, `${nombre}: ${texto.length} caracteres`);
  }
});

test('cada perfil tiene archivo y al menos una capacidad o lenguaje', () => {
  assert.ok(indice.perfiles.length > 0);
  for (const p of indice.perfiles) {
    assert.ok(esNombreSuelto(p.archivo) && fs.existsSync(path.join(DIR, p.archivo)), `${p.id}: sin archivo`);
    assert.ok(p.capacidades.length + p.lenguajes.length > 0, `${p.id}: sin activador`);
    for (const cap of p.capacidades) assert.ok(VOCABULARIO.has(cap), `${p.id}: capacidad desconocida ${cap}`);
  }
});
