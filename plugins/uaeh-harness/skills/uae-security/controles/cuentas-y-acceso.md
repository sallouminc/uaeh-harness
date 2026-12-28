# Cuentas y acceso
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-03 — Autenticación, MFA y recuperación

**Prioridad:** P0 para accesos indebidos; P1 para endurecimiento. **Aplica:** sistemas con cuentas.

Reutiliza un proveedor de identidad mantenido. Exige MFA para administración y accesos de alto impacto; prefiere métodos resistentes al phishing cuando sean compatibles. Reautentica cambios de correo, recuperación de factores, elevación de privilegios y otras operaciones sensibles.

Los enlaces de recuperación deben expirar, estar ligados a la cuenta/acción y consumirse una sola vez. Evita enumeración de cuentas en respuestas, códigos y diferencias evitables de comportamiento. Aplica límites a registro, recuperación y OTP sin permitir bloqueo permanente provocado por terceros. No enlaces cuentas federadas sólo por coincidencia de un correo no verificado.

Si el proyecto almacena contraseñas, usa una biblioteca mantenida y un esquema recomendado como Argon2id con parámetros verificados; no cifrado reversible ni hashes rápidos. No reemplaces un IdP correcto por autenticación propia. [Autenticación][S13], [Password Storage][S14].

**Aceptación:** fallan recuperación repetida, OTP reutilizado, cambio de correo no autorizado y elevación sin reautenticación; los flujos válidos siguen funcionando.

## CTRL-04 — Sesiones, tokens y revocación

**Prioridad:** P0/P1. **Aplica:** sistemas autenticados.

Verifica tokens con el SDK/biblioteca del proveedor: firma, algoritmos permitidos, emisor, audiencia, vigencia y tipo de token esperado. Decodificar un JWT no lo valida. No uses un ID token como access token si el protocolo no lo permite.

Define expiración y revocación tras baja, robo, cambio de rol o recuperación. Para sesiones propias, rota identificadores y refresh tokens con detección de reutilización; coordina solicitudes concurrentes legítimas. En un IdP administrado, respeta su mecanismo en vez de inventar otro protocolo.

En web con cookies usa `Secure`, `HttpOnly`, alcance mínimo y `SameSite` acorde al flujo, además de CTRL-15. Evalúa BFF/cookies protegidas frente a persistir tokens legibles por JavaScript; si se conservan tokens en un SDK cliente, debe documentarse esa exposición y su mitigación. OAuth/OIDC debe verificar redirects exactos, state, nonce y PKCE cuando corresponda.

Cierra o revalida canales persistentes al cambiar permisos; para jobs aplica la distinción entre acciones delegadas pendientes y eventos ya confirmados de CTRL-13. [Sesiones][S15], [REST][S16], [Autenticación][S13].

**Aceptación:** tokens alterados, vencidos, de otro emisor/audiencia y revocados fallan; se mide el tiempo real de retirada de acceso. Cerrar sesión sólo en la interfaz no cumple este control.

## CTRL-05 — Permisos por función y administración

**Prioridad:** P0. **Aplica:** operaciones privadas o administrativas.

Centraliza políticas que relacionen actor, acción, recurso y contexto. Deniega por defecto. Un rol se obtiene de información confiable y vigente, nunca del body, de un selector del cliente o de una declaración del modelo.

Separa funciones de usuario, soporte, administración, exportación y mantenimiento. Limita las cuentas de soporte y las suplantaciones autorizadas: duración, motivo, alcance y auditoría. Revisa quién puede invitar miembros, cambiar roles, cambiar organización y otorgar acceso. Las cuentas de servicio también requieren políticas.

Ocultar botones y proteger pantallas es sólo parte de la experiencia; la política debe aplicarse en cada entrada del servidor o servicio de datos. [Autorización][S17].

**Aceptación:** un usuario común llama directamente a rutas administrativas, altera verbos HTTP o usa una versión vieja de API y sigue sin obtener privilegios. También se prueba la operación con el rol autorizado.

## CTRL-06 — Autorización por objeto y separación de organizaciones

**Prioridad:** P0. **Aplica:** cualquier dato privado, incluso sin multitenencia.

Para cada consulta o modificación valida la relación autorizada con el recurso. Una sesión válida y un UUID difícil de adivinar no conceden acceso. Un `tenantId` enviado por el cliente puede ser un selector, pero sólo se acepta después de verificar membresía vigente. El contexto efectivo lo establece código confiable.

Aplica el mismo alcance a CRUD, listados, búsquedas, agregados, descargas, exportaciones, realtime, colas y herramientas IA. En lotes verifica todos los objetos. Revalida al ejecutar un job cuando una baja o cambio de acceso pueda invalidarlo.

Las referencias relacionadas deben pertenecer al dominio permitido: no insertar una nota de A ligada a un paciente de B. Define cómo se revocan membresías y cómo se invalida su caché. [OWASP BOLA][S10], [Autorización][S17].

**Aceptación:** usa dos usuarios de una organización y otro de una segunda, con roles distintos. Los accesos fuera de política no reciben contenido, metadatos privados ni efectos; los accesos compartidos expresamente autorizados siguen funcionando. Comprueba CRUD, listados, agregados, archivos, jobs y herramientas IA. Usa `403` o `404` de forma consistente según la política de divulgación.

## CTRL-07 — Permisos por campo y respuestas mínimas

**Prioridad:** P0 para campos de autoridad. **Aplica:** entrada/salida de datos estructurados.

Define esquemas y DTOs explícitos para crear, actualizar y responder según el actor. No envíes `req.body` completo al ORM ni retornes documentos completos por comodidad. Campos como `role`, `isAdmin`, `ownerId`, `tenantId`, `paid`, `approved`, tasas, importes calculados o firmas se asignan exclusivamente por lógica autorizada.

Distingue campos capturados por el usuario de los calculados: una venta puede aceptar datos legítimos sin aceptar que el cliente determine su comisión final. En lecturas, evita que serializadores, errores, relaciones anidadas o GraphQL expongan datos no necesarios. [OWASP API3][S18].

**Aceptación:** agregar propiedades protegidas, campos anidados o rutas alternativas no altera autoridad ni valores protegidos; cada rol recibe únicamente sus campos permitidos.

## CTRL-35 — Identidad común sin permisos universales

**Prioridad:** P0 para autorizaciones indebidas; P1 para el diseño. **Aplica:** SSO, JWT, sesiones, APIs y comunicación entre servicios.

Un inicio de sesión compartido puede identificar a la misma persona en varias aplicaciones; cada aplicación debe decidir su membresía, roles y recursos. Verifica firma, emisor, audiencia, vigencia y tipo de token con una política explícita. Un token emitido exclusivamente para A no es válido en B. Si el diseño permite varias audiencias o un intercambio de tokens, documenta y prueba el permiso concreto para B; no prohíbas SSO legítimo ni aceptes todos los tokens del mismo emisor. [JWT BCP][S69].

Para servicios, verifica también identidad del productor, scopes y contexto delegado. Un gateway autenticado no basta si una ruta interna elude la autorización. No confíes en cabeceras de identidad reenviadas desde Internet; sólo acepta las emitidas por el límite confiable identificado.

Prefiere cookies restringidas al host y políticas de origen por aplicación cuando corresponda. Compartir cookies con un dominio padre amplía su alcance; `Path` no constituye una barrera de seguridad. Diseña las sesiones compartidas y su revocación de forma deliberada. [Cookies][S71].

**Aceptación:** un usuario autenticado sin membresía/permiso en B sigue sin acceder a B. CORS, cookies, WebSocket, exportaciones, jobs y recursos directos mantienen el mismo límite; las integraciones y accesos compartidos autorizados funcionan.
