#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DETECTABLES = ['web_frontend', 'api_servidor', 'cuentas', 'base_datos_sql', 'firebase', 'archivos', 'pagos', 'webhooks_colas', 'ia', 'ia_rag_herramientas', 'movil', 'escritorio_extension', 'ci_cd', 'contenedores_iac'];
const MANUALES = ['datos_sensibles', 'multi_organizacion', 'reservas_saldos', 'salida_red_servidor', 'servicios_compartidos', 'proyecto_retirado', 'conversaciones_ia'];
const TODAS = [...DETECTABLES, ...MANUALES];
const OMITIR = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build', '.next', '.dart_tool', 'Pods', 'coverage']);
const EXTENSIONES = { '.js': 'javascript', '.jsx': 'javascript', '.cjs': 'javascript', '.mjs': 'javascript', '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript', '.py': 'python', '.dart': 'dart', '.php': 'php', '.go': 'go', '.java': 'java', '.kt': 'kotlin', '.kts': 'kotlin', '.swift': 'swift', '.rb': 'ruby', '.sql': 'sql' };
const LENGUAJES = ['javascript', 'typescript', 'python', 'dart', 'php', 'go', 'java', 'kotlin', 'swift', 'ruby', 'sql'];
const PAQUETES = {
  web_frontend: ['react', 'vue', 'svelte', 'next', 'nuxt', 'astro', '@angular/core', 'vite'],
  api_servidor: ['express', 'fastify', 'koa', 'hono', '@nestjs/core', 'flask', 'django', 'fastapi', 'laravel/framework', 'codeigniter4/framework', 'gin'],
  cuentas: ['next-auth', '@auth/core', 'passport', 'jsonwebtoken', 'jose', 'firebase/auth', 'firebase_auth', 'lucia', 'clerk', 'bcrypt', 'argon2', 'django.contrib.auth', 'laravel/sanctum'],
  base_datos_sql: ['pg', 'postgres', 'mysql2', 'prisma', 'drizzle-orm', 'typeorm', 'sequelize', 'knex', '@supabase/supabase-js', 'sqlalchemy', 'psycopg'],
  firebase: ['firebase', 'firebase-admin', 'firebase_core', 'cloud_firestore'],
  archivos: ['multer', 'busboy', 'formidable', '@aws-sdk/client-s3', 'firebase_storage', '@supabase/storage-js', '@vercel/blob', 'uploadthing'],
  pagos: ['stripe', '@stripe/stripe-js', 'mercadopago', 'conekta', 'openpay', 'flutter_stripe', 'in_app_purchase', 'purchases_flutter', 'react-native-iap'],
  webhooks_colas: ['bullmq', 'bull', 'amqplib', 'kafkajs', '@upstash/qstash', 'inngest', 'svix'],
  ia: ['@anthropic-ai/sdk', 'anthropic', 'openai', '@google/generative-ai', 'ai', 'langchain', 'llamaindex', 'ollama'],
  ia_rag_herramientas: ['pgvector', '@pinecone-database/pinecone', 'chromadb', 'weaviate-client', '@modelcontextprotocol/sdk', 'mcp'],
  movil: ['react-native', 'expo', '@capacitor/core'],
  escritorio_extension: ['electron', '@tauri-apps/api'],
};

// Segunda capa: muchas apps llaman a sus proveedores por HTTP, sin SDK en el manifiesto.
// Un marcador específico basta para SI; una palabra genérica solo señala candidatos a confirmar.
const CONTENIDO = {
  pagos: /api\.stripe\.com|api\.mercadopago\.com|api(-m)?\.paypal\.com|api\.conekta\.io|checkout\.session|payment_intent/i,
  webhooks_colas: /stripe-signature|x-hub-signature|x-signature/i,
  cuentas: /signInWithPassword|signInWithOAuth|createUserWithEmailAndPassword|bcrypt|argon2|jwt\.verify|jwt\.sign|getServerSession|Set-Cookie/i,
  archivos: /createSignedUrl|putObject|multipart\/form-data/i,
  ia: /api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|chat\/completions|\/v1\/messages/i,
};
const INDICIOS = {
  pagos: /stripe|mercadopago|mercado\s?pago|paypal|conekta|openpay|suscripci[oó]n|subscription|billing/i,
  webhooks_colas: /webhook/i,
  cuentas: /signIn|sign_in|signUp|login|logout|password|contrase[ñn]a|session|jwt|access_token/i,
  archivos: /FormData\(|upload/i,
};
const RED = /fetch\(|axios|http\.request|https\.request|requests\.(?:get|post)|curl_exec|urllib/i;
const CODIGO = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts', '.py', '.php', '.dart', '.go', '.rb', '.java', '.kt', '.kts', '.swift', '.vue', '.svelte', '.astro', '.cs', '.rs']);
const SOLO_INTERFAZ = new Set(['.jsx', '.tsx', '.dart', '.swift']);
const NO_PRODUCTO = /(^|\/)(?:output|docs?|tests?|__tests__|fixtures|e2e|scripts|tools|examples)\//i;
// El nombre de un webhook, cron o worker delata la capacidad aunque viva en scripts/ o tools/.
const NO_PRODUCTO_NOMBRE = /(^|\/)(?:output|docs?|tests?|__tests__|fixtures|e2e|examples)\//i;
const ESTATICO = /(^|\/)(?:public|static|assets)\//i;
const MAXIMO_ARCHIVO = 512 * 1024;
const MAXIMO_TOTAL = 40 * 1024 * 1024;

function esProducto(ruta) { return !NO_PRODUCTO.test(ruta) && !/\.(?:test|spec)\.|_test\./i.test(path.posix.basename(ruta)); }
function indicioPorNombre(ruta) {
  const base = path.posix.basename(ruta);
  return /webhook|cron|worker/i.test(base) && !NO_PRODUCTO_NOMBRE.test(ruta) && !/\.(?:test|spec)\.|_test\.|\.(?:md|mdx|txt|rst)$/i.test(base);
}
function calidad(ruta) {
  const base = path.posix.basename(ruta);
  if (manifiesto(base)) return 0;
  if (/^(?:firebase\.json|firestore\.rules|storage\.rules|manifest\.json|\.gitlab-ci\.yml|bitbucket-pipelines\.yml|vercel\.json|netlify\.toml|Dockerfile.*|docker-compose.*\.ya?ml)$/.test(base) || /(^|\/)\.github\/workflows\/|\.tf$/.test(ruta)) return 1;
  return CODIGO.has(path.posix.extname(ruta).toLowerCase()) ? 2 : 3;
}
function hash(valor) {return crypto.createHash('sha256').update(valor).digest('hex'); }
function relativo(ruta) { return ruta.split(path.sep).join('/'); }
function manifiesto(nombre) { return ['package.json', 'pubspec.yaml', 'requirements.txt', 'pyproject.toml', 'composer.json', 'go.mod', 'Gemfile', 'pom.xml'].includes(nombre) || nombre.startsWith('build.gradle'); }
function seguroParaLeer(nombre) { return !nombre.startsWith('.env') && !/\.(?:pem|key)$/i.test(nombre); }

function argumentos(argv) {
  if (!argv.length || argv[0].startsWith('--')) throw new Error('Uso: node censo-capacidades.cjs <repo> [--salida <archivo.json>] [--json] [--fijar capacidad=SI|NO --evidencia texto]');
  const a = { repo: path.resolve(argv[0]), salida: null, json: false, fijar: null, evidencia: null };
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--json') a.json = true;
    else if (argv[i] === '--salida' && argv[i + 1]) a.salida = path.resolve(argv[++i]);
    else if (argv[i] === '--fijar' && argv[i + 1]) a.fijar = argv[++i];
    else if (argv[i] === '--evidencia' && argv[i + 1]) a.evidencia = argv[++i];
    else throw new Error('Argumento inválido: ' + argv[i]);
  }
  if (!fs.existsSync(a.repo) || !fs.statSync(a.repo).isDirectory()) throw new Error('Repo inexistente: ' + a.repo);
  a.salidaExplicita = a.salida !== null;
  a.salida ||= path.join(a.repo, 'docs', 'harness', 'CAPACIDADES.json');
  if (a.fijar) {
    const m = /^([a-z_]+)=(SI|NO)$/.exec(a.fijar);
    if (!m || !TODAS.includes(m[1]) || !a.evidencia || !a.evidencia.trim()) throw new Error('--fijar exige una capacidad conocida, SI|NO y --evidencia no vacía');
    a.fijar = { clave: m[1], estado: m[2] };
  } else if (a.evidencia !== null) throw new Error('--evidencia requiere --fijar');
  return a;
}

function contiene(dir, ruta) {
  const rel = path.relative(dir, ruta);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
}

// Un enlace en la ruta de salida haría leer o escribir fuera de donde se pidió.
// Se revisa cada tramo hasta llegar al repo (o a una carpeta que lo contiene).
function comprobarSalida(a) {
  for (let actual = a.salida; !contiene(actual, a.repo) && path.dirname(actual) !== actual; actual = path.dirname(actual)) {
    let info = null;
    try { info = fs.lstatSync(actual); } catch (e) { if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw e; }
    if (info && info.isSymbolicLink()) throw new Error('La salida pasa por un enlace simbólico: ' + actual);
  }
  if (a.salidaExplicita) return;
  let existente = path.dirname(a.salida);
  while (!fs.existsSync(existente)) existente = path.dirname(existente);
  if (!contiene(fs.realpathSync.native(a.repo), fs.realpathSync.native(existente))) throw new Error('docs/harness queda fuera del repo: ' + existente);
}

function recorrer(repo) {
  const archivos = [];
  const carpetas = [];
  let parcial = false;
  function visitar(dir, profundidad) {
    let entradas = fs.readdirSync(path.join(repo, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entradas) {
      if (OMITIR.has(e.name) || !seguroParaLeer(e.name) || e.isSymbolicLink()) continue;
      const rel = dir ? dir + '/' + e.name : e.name;
      if (e.isDirectory()) {
        carpetas.push(rel);
        if (profundidad >= 6) parcial = true;
        else visitar(rel, profundidad + 1);
      } else if (e.isFile()) {
        if (archivos.length >= 20000) { parcial = true; return; }
        archivos.push(rel);
      }
    }
  }
  visitar('', 0);
  return { archivos: archivos.sort(), carpetas: carpetas.sort(), parcial };
}

function paquetesDe(ruta, contenido) {
  const nombre = path.posix.basename(ruta);
  if (nombre === 'package.json' || nombre === 'composer.json') {
    try {
      const j = JSON.parse(contenido);
      const grupos = nombre === 'package.json' ? ['dependencies', 'devDependencies'] : ['require', 'require-dev'];
      return grupos.flatMap((g) => Object.keys(j[g] || {}));
    } catch { return []; }
  }
  if (nombre === 'pubspec.yaml') return [...contenido.matchAll(/^\s{0,4}([\w-]+):\s*(?:\^|\d|\{|["'<>=#]|any\b|$)/gm)].map((m) => m[1]);
  if (nombre === 'requirements.txt') return requisitos(contenido).map(nombrePython);
  if (nombre === 'pyproject.toml') return pyproject(contenido).map(nombrePython);
  if (nombre === 'go.mod') return [...contenido.matchAll(/^\s*(?:require\s+)?([\w./-]+)\s+v\d/gm)].map((m) => m[1].replace(/\/v\d+$/, '').split('/').pop());
  if (nombre === 'Gemfile') return [...contenido.matchAll(/\bgem\s*\(?\s*["']([^"']+)/g)].map((m) => m[1]);
  if (nombre === 'pom.xml') return [...contenido.matchAll(/<artifactId>([^<]+)<\/artifactId>/g)].map((m) => m[1]);
  if (nombre.startsWith('build.gradle')) {
    // Coordenada con o sin versión, y la forma group/name: se devuelven grupo y artefacto.
    const coordenadas = [...contenido.matchAll(/["']([\w.-]+):([\w.-]+)(?::[^"'\n]*)?["']/g)];
    const mapas = [...contenido.matchAll(/\bgroup\s*[:=]\s*["']([\w.-]+)["']\s*,\s*name\s*[:=]\s*["']([\w.-]+)["']/g)];
    return [...coordenadas, ...mapas].flatMap((m) => [m[1], m[2]]);
  }
  return [];
}

function nombrePython(nombre) { return nombre.toLowerCase().replace(/_/g, '-'); }

function requisitos(contenido) {
  return contenido.split('\n').flatMap((linea) => {
    const m = /^\s*(?:-e|--editable)[\s=].*[#&]egg=([\w.-]+)/.exec(linea) || /^\s*([A-Za-z0-9][\w.-]*)\s*(?:\[[^\]]*\]\s*)?(?:$|[<>=!~;@(#])/.exec(linea);
    return m ? [m[1]] : [];
  });
}

function pyproject(contenido) {
  // Listas PEP 508: el nombre abre la cadena.
  const nombres = [...contenido.matchAll(/["']([\w.-]+)\s*(?:\[[^\]]*\])?\s*(?:[<>=!~;@(]|["'])/g)].map((m) => m[1]);
  // Tablas de Poetry: el nombre es la clave, o el final del encabezado.
  let enTabla = false;
  for (const linea of contenido.split('\n')) {
    const seccion = /^\s*\[\[?([^\]]+)\]/.exec(linea);
    if (seccion) {
      const t = /^tool\.poetry\.(?:group\.[\w-]+\.)?(?:dev-)?dependencies(?:\.["']?([\w.-]+?)["']?)?$/.exec(seccion[1].trim());
      enTabla = !!t && !t[1];
      if (t && t[1]) nombres.push(t[1]);
    } else if (enTabla) {
      const clave = /^\s*["']?([\w-]+)["']?\s*[=.]/.exec(linea);
      if (clave) nombres.push(clave[1]);
    }
  }
  return nombres;
}

function censar(a) {
  comprobarSalida(a);
  const anterior = fs.existsSync(a.salida) ? JSON.parse(fs.readFileSync(a.salida, 'utf8')) : null;
  const manual = anterior && anterior.manual && typeof anterior.manual === 'object' ? { ...anterior.manual } : {};
  if (a.fijar) manual[a.fijar.clave] = { estado: a.fijar.estado, evidencia: a.evidencia, fecha: new Date().toISOString() };
  const recorrido = recorrer(a.repo);
  const { archivos, carpetas } = recorrido;
  let parcial = recorrido.parcial;
  let leidos = 0;
  let bytes = 0;
  const evidencias = Object.fromEntries([...DETECTABLES, 'salida_red_servidor'].map((k) => [k, []]));
  const indicios = Object.fromEntries([...DETECTABLES, 'salida_red_servidor'].map((k) => [k, []]));
  const huellas = [];
  const carpetasMarcador = [];
  const archivosMarcador = new Set();
  const lenguajes = new Set();
  const agregar = (clave, ruta, marcador) => {
    archivosMarcador.add(ruta);
    if (!evidencias[clave].some((x) => x.ruta === ruta && x.marcador === marcador)) evidencias[clave].push({ ruta, marcador });
  };
  const sospechar = (clave, ruta, marcador) => {
    archivosMarcador.add(ruta);
    if (!indicios[clave].some((x) => x.ruta === ruta)) indicios[clave].push({ ruta, marcador });
  };
  const porContenido = (m) => 'contenido:' + m[0].toLowerCase().replace(/\s+/g, ' ');
  const tienePaquete = new Set();
  for (const ruta of archivos) {
    const base = path.posix.basename(ruta);
    const ext = path.posix.extname(ruta).toLowerCase();
    if (EXTENSIONES[ext]) lenguajes.add(EXTENSIONES[ext]);
    if (manifiesto(base)) {
      const contenido = fs.readFileSync(path.join(a.repo, ruta), 'utf8');
      huellas.push([ruta, hash(contenido)]);
      leidos++;
      for (const paquete of paquetesDe(ruta, contenido)) {
        tienePaquete.add(paquete);
        for (const [clave, marcadores] of Object.entries(PAQUETES)) {
          if (marcadores.some((m) => paquete === m || (m === 'gin' && paquete === 'gin-gonic/gin')) ||
            (clave === 'pagos' && (/^@paypal\//.test(paquete) || /^@revenuecat\//.test(paquete))) ||
            (clave === 'ia_rag_herramientas' && /^@qdrant\//.test(paquete)) ||
            (clave === 'ia' && /^@langchain\//.test(paquete)) ||
            (clave === 'movil' && /^@ionic\//.test(paquete))) agregar(clave, ruta, paquete);
        }
      }
      if (base === 'pubspec.yaml' && /\bflutter\s*:/.test(contenido)) agregar('movil', ruta, 'flutter');
    }
    if (ext === '.html' && !NO_PRODUCTO.test(ruta)) agregar('web_frontend', ruta, '*.html');
    if (ext === '.sql' && !/(^|\/)output\//i.test(ruta)) { agregar('base_datos_sql', ruta, '*.sql'); huellas.push([ruta, hash(fs.readFileSync(path.join(a.repo, ruta)))]); }
    if (base === 'firebase.json' || base === 'firestore.rules' || base === 'storage.rules') {
      agregar('firebase', ruta, base);
      if (base === 'storage.rules') agregar('archivos', ruta, base);
      huellas.push([ruta, hash(fs.readFileSync(path.join(a.repo, ruta)))]);
    }
    if (base === 'manifest.json') {
      const contenido = fs.readFileSync(path.join(a.repo, ruta), 'utf8');
      if (/"manifest_version"\s*:/.test(contenido)) { agregar('escritorio_extension', ruta, 'manifest_version'); huellas.push([ruta, hash(contenido)]); }
    }
    if (/(^|\/)(?:app|pages)\/api\//.test(ruta) && tienePaquete.has('next')) agregar('api_servidor', ruta, 'next app/api|pages/api');
    if (/webhook/i.test(ruta) && esProducto(ruta)) agregar('webhooks_colas', ruta, base);
    else if ((/cron|worker/i.test(ruta) && esProducto(ruta)) || indicioPorNombre(ruta)) sospechar('webhooks_colas', ruta, base);
    if (/(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(ruta) || /(^|\/)(\.gitlab-ci\.yml|bitbucket-pipelines\.yml|vercel\.json|netlify\.toml)$/.test(ruta)) agregar('ci_cd', ruta, base);
    if (/^Dockerfile/.test(base) || /^docker-compose.*\.ya?ml$/.test(base) || ext === '.tf') agregar('contenedores_iac', ruta, base);
  }
  for (const ruta of carpetas) {
    const base = path.posix.basename(ruta);
    const marcar = (clave, marcador) => { agregar(clave, ruta, marcador); carpetasMarcador.push(ruta); };
    if (base === 'migrations' && !/(^|\/)output\//i.test(ruta)) marcar('base_datos_sql', 'migrations/');
    if (ruta.endsWith('supabase/functions')) marcar('api_servidor', 'supabase/functions/');
    if (base === 'functions' && tienePaquete.has('firebase-functions')) marcar('api_servidor', 'firebase-functions');
    if ((base === 'android' || base === 'ios') && (archivos.some((f) => f.startsWith(ruta + '/') && /(?:build\.gradle|Podfile$|AndroidManifest\.xml$)/.test(f)) || carpetas.some((d) => d.startsWith(ruta + '/') && d.endsWith('.xcodeproj')))) marcar('movil', base + '/');
    if (base === 'k8s' || base === 'helm') marcar('contenedores_iac', base + '/');
  }
  if (tienePaquete.has('next')) for (const ruta of carpetas) if (/(^|\/)(?:app|pages)\/api$/.test(ruta)) { agregar('api_servidor', ruta, 'next app/api|pages/api'); carpetasMarcador.push(ruta); }
  for (const ruta of archivos) {
    const ext = path.posix.extname(ruta).toLowerCase();
    if (!CODIGO.has(ext) || !esProducto(ruta)) continue;
    const { size } = fs.statSync(path.join(a.repo, ruta));
    if (size > MAXIMO_ARCHIVO || bytes + size > MAXIMO_TOTAL) { parcial = true; continue; }
    const contenido = fs.readFileSync(path.join(a.repo, ruta), 'utf8');
    bytes += size;
    leidos++;
    for (const [clave, patron] of Object.entries(CONTENIDO)) {
      const m = patron.exec(contenido);
      if (m) agregar(clave, ruta, porContenido(m));
    }
    for (const [clave, patron] of Object.entries(INDICIOS)) {
      const m = patron.exec(contenido);
      if (m) sospechar(clave, ruta, porContenido(m));
    }
    const red = !SOLO_INTERFAZ.has(ext) && RED.exec(contenido);
    if (red) sospechar('salida_red_servidor', ruta, porContenido(red));
    if (tienePaquete.has('@supabase/supabase-js') && /\.auth\b/.test(contenido)) agregar('cuentas', ruta, '@supabase/supabase-js auth');
    if (/\bfirebase\/auth\b/.test(contenido)) agregar('cuentas', ruta, 'firebase/auth');
    if (/\bdjango\.contrib\.auth\b/.test(contenido)) agregar('cuentas', ruta, 'django.contrib.auth');
  }
  const yaIncluidos = new Set(huellas.map(([ruta]) => ruta));
  for (const ruta of archivosMarcador) {
    if (!yaIncluidos.has(ruta) && archivos.includes(ruta)) {
      huellas.push([ruta, hash(fs.readFileSync(path.join(a.repo, ruta)))]);
      yaIncluidos.add(ruta);
    }
  }
  // Un NO solo vale si se pudo mirar: recorrido completo y algo leído, o un repo sin un solo archivo.
  const vacio = !archivos.some((f) => !f.startsWith('docs/harness/') && path.resolve(a.repo, f) !== a.salida);
  const puedeNegar = !parcial && (leidos > 0 || vacio);
  const detectados = LENGUAJES.filter((x) => lenguajes.has(x));
  const huella = hash(JSON.stringify({ archivos: huellas.sort((x, y) => x[0].localeCompare(y[0])), carpetas: [...new Set(carpetasMarcador)].sort(), lenguajes: detectados, puedeNegar }));
  if (!a.fijar && anterior && anterior.version_censo === 3 && anterior.huella === huella && anterior.recorrido === (parcial ? 'PARCIAL' : 'COMPLETO')) return { datos: anterior, sinCambios: true };
  const capacidades = {};
  for (const clave of TODAS) {
    if (manual[clave] && ['SI', 'NO'].includes(manual[clave].estado)) capacidades[clave] = { estado: manual[clave].estado, origen: 'manual', evidencia: manual[clave].evidencia };
    else {
      const despues = (ruta) => (clave === 'salida_red_servidor' && ESTATICO.test(ruta) ? 1 : 0);
      const mejores = (lista = []) => lista.sort((x, y) => despues(x.ruta) - despues(y.ruta) || calidad(x.ruta) - calidad(y.ruta)).slice(0, 5);
      const evidencia = mejores(evidencias[clave]);
      const candidatos = mejores(indicios[clave]);
      // La máquina no sabe si una llamada de red sale del servidor: solo --fijar lo decide.
      if (clave === 'salida_red_servidor' && candidatos.length) capacidades[clave] = { estado: 'POR_DETERMINAR', origen: 'indicio', evidencia: candidatos };
      // Las manuales nunca salen NO: la máquina no puede descartarlas.
      else if (MANUALES.includes(clave)) capacidades[clave] = { estado: 'POR_DETERMINAR', origen: 'no_detectable', evidencia };
      else if (evidencia.length) capacidades[clave] = { estado: 'SI', origen: 'detectado', evidencia };
      else if (candidatos.length) capacidades[clave] = { estado: 'POR_DETERMINAR', origen: 'indicio', evidencia: candidatos };
      else capacidades[clave] = { estado: puedeNegar ? 'NO' : 'POR_DETERMINAR', origen: 'detectado', evidencia };
    }
  }
  const datos = { version_censo: 3, generado: new Date().toISOString(), recorrido: parcial ? 'PARCIAL' : 'COMPLETO', huella, lenguajes: detectados, capacidades, manual };
  fs.mkdirSync(path.dirname(a.salida), { recursive: true });
  fs.writeFileSync(a.salida, JSON.stringify(datos, null, 2) + '\n');
  return { datos, sinCambios: false };
}

function main() {
  try {
    const a = argumentos(process.argv.slice(2));
    const { datos, sinCambios } = censar(a);
    if (a.json) console.log(JSON.stringify(datos));
    else if (sinCambios) console.log('SIN_CAMBIOS');
    else {
      for (const [clave, c] of Object.entries(datos.capacidades)) console.log(`${c.estado}  ${clave}  ${Array.isArray(c.evidencia) ? (c.evidencia[0]?.ruta || '-') : c.evidencia}`);
      const porConfirmar = Object.entries(datos.capacidades).filter(([, c]) => c.origen === 'indicio');
      if (porConfirmar.length) {
        console.log('Por confirmar (una sola vez):');
        for (const [clave, c] of porConfirmar) console.log(`${clave}  ${c.evidencia.map((x) => x.ruta).join(', ')}`);
        console.log(`Ejemplo: node censo-capacidades.cjs <repo> --fijar ${porConfirmar[0][0]}=NO --evidencia "motivo"`);
      }
    }
  } catch (e) { console.error('ERROR: ' + e.message); process.exitCode = 2; }
}

if (require.main === module) main();
module.exports = { argumentos, censar };
