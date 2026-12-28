# Datos
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-09 — Base de datos y políticas de acceso

**Prioridad:** P0. **Aplica:** persistencia de datos privados.

Separa credenciales de runtime, migración, administración y backup. El runtime sólo tiene los permisos que necesita; no debe alterar esquemas o políticas por defecto. Protege red, conexiones y acceso administrativo. Documenta las vías de acceso directo y mediado por backend.

Si se usa PostgreSQL con filas compartidas entre organizaciones, evalúa RLS como defensa adicional y verifica su comportamiento con el rol real. Si se usa Firebase, se prueban Security Rules para clientes y autorización/IAM del backend por separado: el SDK de servidor omite esas reglas. Se aplican los perfiles detallados `perfil-*.md`. [PostgreSQL RLS][S20], [Firestore][S21].

**Aceptación:** fallan lectura, inserción, modificación y borrado cruzados, incluidos cambios de propietario/organización. El rol de aplicación no puede desactivar las protecciones. Los tests no se ejecutan como superusuario para acreditar este control.

## CTRL-19 — Cifrado y gestión de llaves

**Prioridad:** P0 ante exposición sensible sin protección; P1 en gestión. **Aplica:** datos sensibles.

Clasifica qué protección se necesita en transporte, almacenamiento, copias y dispositivo. Verifica el cifrado efectivo del proveedor y quién puede usar las llaves. Si el modelo de amenazas exige cifrado por campo, usa bibliotecas mantenidas y cifrado autenticado con manejo correcto de nonces; no diseñes criptografía propia.

Separa llaves y datos, limita acceso al KMS/gestor, registra uso y ensaya rotación. Distingue rotar credenciales de rotar una llave que cifra datos existentes: esta última requiere compatibilidad, re-cifrado o versiones de llaves. Mantén material necesario para restaurar copias autorizadas.

El cifrado en reposo no impide que una aplicación con permiso excesivo lea datos. Conservar controles de autorización sigue siendo necesario. [Cryptographic Storage][S28].

**Aceptación:** se verifica quién puede descifrar; fallos de llave no exponen datos ni activan fallback en claro; la rotación permite leer datos vigentes y restaurar una copia de prueba.

## CTRL-20 — Minimización, retención y terceros

**Prioridad:** P1; P0 si hay divulgación indebida. **Aplica:** datos personales, clínicos o financieros.

Define por categoría finalidad, necesidad, acceso, proveedores receptores, conservación y borrado. Elimina campos innecesarios y usa datos sintéticos en desarrollo. Revisa analítica, grabación de sesiones, APM, correo, soporte, procesadores de archivos y proveedores IA.

Debe haber retención configurable y exportación/corrección/borrado autorizados y trazables según la política validada del proyecto. Considera réplicas, índices, embeddings, caches, backups y retenciones legítimas; no prometas borrar al instante una copia que no permite borrado selectivo.

Antes de transmitir datos sensibles a un proveedor, verifica configuración y condiciones aplicables a uso, entrenamiento, retención, acceso y ubicación. No asumas que usar API equivale automáticamente a una política determinada. [LLM Sensitive Information Disclosure][S37].

**Aceptación:** se sigue un registro sintético a todos sus destinos; se demuestra el alcance real de eliminación/exportación. Las bases y plazos legales o institucionales pendientes se registran para validación; esta guía no los inventa.

## CTRL-21 — Cachés, exportaciones y filtraciones indirectas

**Prioridad:** P0. **Aplica:** respuestas privadas y derivados.

Decide explícitamente qué puede cachearse. Usa `Cache-Control: no-store` donde se requiera evitar persistencia y configura CDN, SSR, service workers y caches internas de forma compatible. Si se cachean datos autorizados, la clave y su invalidación deben reflejar organización, identidad y permisos relevantes.

Autoriza tanto generar como descargar una exportación; elimina temporales según política. Evita datos privados en URLs, previews, errores y mapas de origen públicos. En CSV/hojas, exporta texto no confiable de modo que la aplicación destino no lo interprete como fórmula; prueba el formato real sin alterar importes legítimos. No presupongas que una estrategia de escape sirve para todos los consumidores o sobrevive a guardar y reabrir un CSV. [CSV Injection][S55].

Una cifra agregada o una cita de búsqueda puede revelar información: define quién puede verla. Estas comprobaciones concretan el mínimo acceso y la respuesta mínima para los derivados del proyecto. [API3][S18].

**Aceptación:** obtener primero una respuesta con A y repetir con B no entrega contenido anterior; revocar acceso invalida derivados según su plazo; el archivo exportado abre sin ejecutar contenido activo no autorizado.

## CTRL-22 — Auditoría, errores y detección

**Prioridad:** P1; esencial para investigar operaciones sensibles. **Aplica:** servicios en operación.

Registra eventos estructurados con tiempo UTC, identificador de solicitud, actor, organización, acción, recurso interno y resultado. Incluye fallos de autorización, cambios de rol, exportaciones, acceso administrativo y acciones de IA relevantes. Limita tamaño, retención y volumen; sanitiza saltos de línea y contenido no confiable.

No registres contraseñas, tokens, cookies, llaves, cadenas de conexión ni cuerpos clínicos/financieros completos. La redacción debe cubrir servidor, proxy, SDK, APM y crash reporting. Separa permisos de escritura/lectura de auditoría; reduce la capacidad del runtime de alterar registros previos.

Errores públicos deben ser controlados y sin stack traces; conserva la correlación interna. Configura alertas accionables con responsable, umbral y procedimiento: abuso de acceso, exportaciones atípicas, fallos de firma, gasto, errores de protección y fallos de backup. [Logging][S29].

**Aceptación:** marcadores sensibles sintéticos no aparecen en logs/trazas; un usuario normal no borra su auditoría; un evento de prueba dispara la alerta prevista y se verifica su recepción.

## CTRL-23 — Copias de seguridad y restauración

**Prioridad:** P1; requisito previo a operar datos cuya pérdida sea inaceptable. **Aplica:** estado persistente.

Define RPO (pérdida máxima de datos tolerable) y RTO (tiempo objetivo de recuperación) para el proyecto; no los inventes como compromisos comerciales. Automatiza copias cifradas, retención y alertas. Separa permisos para que una credencial de aplicación comprometida no pueda borrar todas las copias.

Conserva lo necesario para reconstruir datos, archivos, configuración, reglas y acceso a llaves. Evalúa protección contra borrado o inmutabilidad según riesgo. Ensaya restauración aislada y mide integridad, permisos, tiempo y datos recuperables. Evita reactivar webhooks, mensajes o jobs externos al restaurar una copia de prueba.

Programa una frecuencia de ejercicios acorde a cambios e impacto, con responsable. Una copia completada sin ensayo no demuestra capacidad de recuperación. [NIST Recovery][S30].

**Aceptación:** existe evidencia de una restauración de prueba reciente, medible y utilizable; el proceso no sobrescribe producción ni envía mensajes ni cobros reales.
