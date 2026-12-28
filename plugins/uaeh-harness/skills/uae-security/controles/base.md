# Controles universales: inventario, secretos, entradas, cuentas maestras y riesgo residual
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-01 — Inventario y modelo de amenazas

**Prioridad:** P1; requisito previo al resto. **Aplica:** siempre.

Identifica activos, actores, límites de confianza y casos de abuso concretos. Distingue al usuario anónimo, usuario autenticado, empleado de otra organización, administrador, proveedor externo y servicio comprometido. Para cada dato sensible, identifica quién puede leerlo, modificarlo, exportarlo y borrarlo.

Mantén el inventario junto al código. Agrega a revisión nuevas rutas, cambios de identidad, permisos, proveedores, datos y herramientas IA. Usa ASVS como referencia de requisitos y MASVS para móvil; registra versión y alcance si haces un mapeo formal, sin afirmar conformidad completa por usar esta guía. [ASVS][S01], [MASVS][S11].

**Aceptación:** el inventario permite localizar quién autoriza cada entrada y qué prueba lo verifica. Una ruta privada nueva sin política o cobertura aparece como fallo de revisión/CI según la estructura del proyecto.

## CTRL-02 — Secretos y credenciales

**Prioridad:** P0 ante exposición; P1 para mantenimiento. **Aplica:** siempre que existan credenciales.

Usa secretos de servidor con permisos mínimos y separación por proyecto/ambiente. Prefiere identidad de servicio y credenciales temporales cuando el proveedor lo permita. Mantén `.env` local fuera de Git y del build; `.env.example` sólo contiene nombres y valores ficticios.

Integra y comprueba la referencia de `.gitignore` incluida en este control. Ignorar una ruta no retira archivos ya versionados, no elimina el historial y no detecta secretos escritos en otros archivos; complementa la exclusión con análisis de contenido, CI y protección de publicación cuando esté disponible. [Git ignore][S79].

Revisa árbol actual, historia disponible, bundles, binarios, sourcemaps, imágenes de contenedor, logs y artefactos. Una credencial confirmada expuesta requiere revocación/rotación y revisión de uso; borrarla no la invalida. No muestres su valor en el informe. El saneamiento del historial es una acción separada con impacto en colaboradores.

No incrustes claves privilegiadas en JavaScript, Flutter, variables públicas de build ni assets. Clasifica las claves públicas de configuración Firebase según su función real; no las confundas con cuentas de servicio o secretos de IA. [Secretos][S06], [Vite][S07], [Flutter][S08], [Firebase keys][S12].

**Aceptación:** el artefacto distribuible no contiene secretos privilegiados; el escaneo cubre el alcance declarado; una rotación verificada demuestra que la credencial anterior deja de funcionar. Si no se pudo revocar, sigue pendiente.

### Referencia de `.gitignore` y prevención de credenciales publicadas

Base para adaptar, sin reemplazar el contenido existente:

```gitignore
# Configuración local que puede contener credenciales.
.env
.env.*

# Únicamente nombres de variables y valores ficticios.
!.env.example

# Carpetas reservadas para secretos locales, a cualquier profundidad.
.secrets/
secrets-local/

# Configuración privada de firma Android, si existe.
**/android/key.properties

# Añadir las rutas privadas reales detectadas en este proyecto.
# /config/firebase-admin-private.json
# /signing/release-signing.p12
```

Las dos últimas rutas son ejemplos comentados, no protegen archivos hasta adaptarlas. Conserva llaves privadas, credenciales administrativas y material privado de firma fuera del repo o en rutas excluidas explícitas. Las excepciones para plantillas adicionales necesitan revisión: el sufijo `example` no garantiza que el contenido sea ficticio.

No agregues patrones generales como `*.json`, `*.pem`, `*.crt` o `*lock*`: pueden ocultar manifiestos, certificados públicos, fixtures legítimos y lockfiles necesarios para reproducir el proyecto. Si una excepción es legítima, debe ser específica y seguir pasando el análisis de secretos. Un repo privado también necesita estas medidas.

**Comprobación desde la raíz del repo, sin imprimir contenidos:**

```sh
git check-ignore -v -n --no-index -- .env .env.local .env.example .secrets/probe.txt secrets-local/probe.txt package-lock.json certs/public.crt
git ls-files -ci --exclude-standard
```

El primer comando muestra la regla efectiva, incluso para nombres ya versionados; una regla de negación como `!.env.example` indica que la ruta vuelve a ser incluible. Su código de salida agregado no sustituye comprobar cada resultado. El segundo lista archivos versionados que coinciden con reglas de exclusión; revisa cuáles son realmente sensibles, sin inferir que todos lo sean. Añade los nombres/rutas reales detectados. [check-ignore][S80], [ls-files][S81].

Si una ruta privada confirmada ya estaba versionada, prepara y aplica dentro del alcance autorizado `git rm --cached -- RUTA_PRIVADA_CONFIRMADA`, reemplazando ese marcador por una ruta exacta. Revisa el diff; conserva la copia local necesaria. No ejecutes una eliminación masiva del índice. Este cambio deja de versionar la ruta hacia adelante; no borra commits anteriores ni invalida credenciales. [Git ignore][S79].

**Si hubo exposición:** prioriza revocación/rotación y revisión de uso, registra la sustitución sin mostrar el secreto y trata el historial por separado. Una reescritura necesita coordinación por su impacto en clones y revisiones; no se ejecuta automáticamente como parte de añadir `.gitignore`. [GitHub: datos sensibles][S82].

**Capas complementarias:** escaneo antes del commit cuando sea viable, repetición obligatoria en CI y push protection/secret scanning de GitHub cuando estén disponibles para ese repo y configuración. Comprueba la activación real; un hook local es eludible y la detección depende de los patrones soportados. No declares que se impide cualquier secreto por activar una sola herramienta. [GitHub push protection][S83].

Revisa también reglas de empaquetado y builds, como `.dockerignore` si existe Docker: las exclusiones de Git no se aplican automáticamente a una copia local del contexto de construcción, publicación de paquetes o subida de artefactos. Verifica el resultado distribuido con CTRL-02/T-24.

**Aceptación adicional T-49:** rutas privadas ficticias excluidas, plantillas saneadas y manifiestos/lockfiles disponibles, índice inspeccionado y protección de contenido probada. No uses credenciales reales como canario. Registrar por separado alcance de árbol, historial, cambios propuestos y artefactos.

## CTRL-08 — Validación e inyección

**Prioridad:** P0 ante inyección; P1 para límites adicionales. **Aplica:** toda entrada no confiable.

Valida tipos, formatos, rangos, longitudes, profundidad, número de elementos y campos desconocidos en el servidor. Incluye parámetros, body, mensajes de cola y respuestas externas. No apliques limpiezas globales que destruyan texto clínico, nombres o contenido legítimo. [Validación][S19].

Parametriza valores SQL. Para columnas, tablas u ordenamiento, selecciona identificadores fijos mediante un mapa permitido. Revisa consultas raw aunque uses ORM. No aceptes expresiones o filtros NoSQL completos desde el cliente. No concatenes entradas en shell, plantillas ejecutables o código; evita `eval` y deserialización insegura. Revisa merges de objetos que puedan modificar prototipos. [SQL][S09], [Express][S42].

**Aceptación:** texto con sintaxis SQL se trata como dato; objetos/operadores donde se espera un valor simple fallan; entradas enormes o profundas se rechazan antes del procesamiento costoso; la autorización permanece intacta.

## CTRL-39 — Cuentas maestras, personas y equipos de desarrollo

**Prioridad:** P1; P0 para credenciales comprometidas o accesos indebidos. **Aplica:** el plano administrativo de todo proyecto.

Inventaría cuentas de Git, cloud, DNS/registrador, correo de recuperación, identidad, tiendas, pagos y gestores de secretos. Usa identidades nominativas, privilegio mínimo, mecanismos de recuperación custodiados y baja de colaboradores. Prioriza autenticación resistente al phishing, como FIDO/WebAuthn cuando esté disponible, especialmente en cuentas de alto impacto. No rebajes la recuperación a una vía más débil sin tratar ese riesgo. [CISA MFA][S74].

Protege equipos que acceden a código, tokens o producción: parches, bloqueo, cifrado de disco, sesiones restringidas y separación de contextos de trabajo según riesgo. Revisa extensiones, plugins, paquetes y servidores MCP antes de conceder acceso. Un proyecto no confiable o una instrucción dentro de un archivo no puede autorizar lectura de secretos de otros proyectos.

Documenta qué cambios administrativos necesitan revisión, quién recibe alertas y cómo recuperar el acceso si se pierde un dispositivo. No almacenes llaves de recuperación junto al único sistema que permiten recuperar. El código de la app no puede demostrar por sí solo estas propiedades externas.

**Aceptación:** se comprueban los controles administrativos accesibles y se registra evidencia sin exponer credenciales; los inaccesibles quedan pendientes. Hay una ruta de revocación y recuperación ensayable que no depende exclusivamente de la cuenta comprometida.

## CTRL-42 — Riesgo residual y vigencia de la evidencia

**Prioridad:** P1. **Aplica:** siempre.

Para cada liberación registra alcance, commit/artefacto, configuración, ambiente, fecha, pruebas y límites conocidos. Un resultado no se hereda automáticamente a otro repo, ambiente, versión o proyecto. Un cambio de proveedor, rol, permiso, integración, ruta crítica, dependencia o modelo de datos obliga a reevaluar los controles afectados.

Describe escenarios residuales, impacto posible, barreras existentes, señales de detección, recuperación, responsable y próxima revisión. No asignes porcentajes de invulnerabilidad. `NO_VERIFICADO` debe seguir visible aunque el análisis automático no encuentre problemas. [NIST CSF][S68].

Debe existir un plan de medición/revisión con fuentes reales, política versionada, responsables y cadencia. Una plantilla de indicadores no acredita que el monitoreo esté activo.

Para exposición o datos de alto impacto, planifica una revisión independiente proporcional, enfocada en autorización, lógica de negocio y límites comunes; no basta repetir el mismo escáner. Prueba en un entorno controlado la recuperación y contención de una dependencia compartida. Reaplica revocaciones y políticas vigentes después de restaurar datos.

Si una copia contiene varios proyectos, restaura sólo el alcance autorizado en un destino aislado y comprueba los permisos antes de habilitarlo. Recuperar P no debe dejar accesibles desde P los datos, archivos, índices, credenciales o membresías privados de Q, aunque compartieran sistema de respaldo.

**Aceptación:** se puede explicar qué está implementado, qué fue probado, qué queda pendiente y qué podría fallar. El responsable puede decidir con evidencia; nadie firma ni publica una promesa de protección absoluta por haber completado esta guía.
