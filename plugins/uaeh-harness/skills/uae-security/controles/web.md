# Web, transporte y cliente
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-14 — XSS, contenido y protección del navegador

**Prioridad:** P0 si permite robo/acciones sensibles; P1 en endurecimiento. **Aplica:** interfaces web o contenido HTML.

Usa renderizado seguro por defecto; trata texto como texto. Si se acepta HTML, se aplica un sanitizador mantenido con política explícita. Revisa Markdown, vistas de archivos, correos HTML y respuestas de IA. No introduzcas contenido externo en `innerHTML`, atributos ejecutables, scripts o URLs sin la protección adecuada al contexto. [XSS][S25].

Configura CSP compatible con recursos reales; usa nonces impredecibles o hashes cuando corresponda. Evita excepciones amplias como solución permanente. Se pueden observar reportes antes de imponer una política, pero `Report-Only` no bloquea ataques y debe figurar como tal.

Configura protección contra framing, `X-Content-Type-Options`, política de referer y permisos de navegador según necesidades. No atribuyas al mero uso de Helmet una validación completa. [REST][S16], [Express][S42].

**Aceptación:** contenido adversario almacenado, reflejado y generado por IA no ejecuta código; login, pagos, recursos y flujos legítimos funcionan con las cabeceras efectivas.

## CTRL-15 — CORS, CSRF y redirecciones

**Prioridad:** P0/P1 según exposición. **Aplica:** flujos web.

CORS controla determinadas interacciones del navegador; no autentica ni bloquea clientes externos a éste. Configura orígenes exactos, protocolos y puertos permitidos; no reflejes cualquier `Origin`. Los flujos con credenciales requieren configuración específica; no mezcles credenciales con un comodín. No conviertas la ausencia de `Origin` en permiso de acceso.

Si cookies u otras credenciales automáticas autentican cambios de estado, usa la protección CSRF del framework o un diseño equivalente comprobado: tokens y validación de origen/metadatos según arquitectura. `SameSite` es una capa adicional. Evita cambios de estado mediante GET. Un webhook puede quedar fuera de CSRF si su autenticación criptográfica está implementada, sin quitar CSRF al resto de la app. [CSRF][S26], [REST][S16].

Los redirects, deep links y destinos de retorno deben ajustarse a una lista/política estricta; no utilices un `returnUrl` libre.

**Aceptación:** una página de origen no permitido no puede provocar una operación autenticada sensible; preflight y flujos autorizados funcionan; un cliente externo sigue necesitando autenticación y autorización.

## CTRL-16 — Transporte, borde y proxies

**Prioridad:** P0 para transporte inseguro de datos sensibles; P1 en el resto. **Aplica:** conexiones de red.

Usa TLS con verificación de certificado y hostname en clientes, servicios y conexiones de datos según el despliegue. No desactives validación para resolver errores. Mantén certificados y renovación comprobables.

En web, habilita HSTS cuando los dominios afectados estén preparados para HTTPS; no actives `includeSubDomains` o preload sin revisar su alcance. Configura balanceador, límites de conexión y timeouts. Un WAF/CDN puede añadir mitigación de tráfico, pero conserva autorización y límites en el origen.

Si se confía en cabeceras de identidad del proxy, se impide acceso directo que permita falsificarlas. En Express configura `trust proxy` según rutas y saltos reales; no copies indiscriminadamente `true` o `1`. Restringe métricas, paneles, debug y servicios internos. [Express][S42], [Proxies][S43].

**Aceptación:** certificado inválido falla; una cabecera reenviada falsa no permite saltar cuotas ni autenticación; el origen no expone un camino alternativo sin protección.

## CTRL-36 — Seguridad aunque el cliente sea analizado o modificado

**Prioridad:** P0 para secretos o autoridad indebida en el cliente; P1 para verificación. **Aplica:** web, móvil, escritorio, extensiones y clientes de API.

Modela que una persona puede inspeccionar lo que recibe, observar endpoints, modificar variables locales y llamar directamente a los servicios. Aplica permisos, importes, planes, saldos y transiciones de negocio en el componente que sea autoridad sobre el recurso. No aceptes como prueba de permiso un botón oculto, una ruta no documentada, un identificador difícil de adivinar o una respuesta de IA.

Mantén secretos privilegiados y decisiones remotas sensibles fuera del cliente. Para propiedad intelectual, evalúa ejecutar lógica reservada en un servicio cuando sea compatible con el producto, datos, latencia y funcionamiento offline. Una aplicación enteramente local no puede imponer restricciones inviolables frente al propietario del dispositivo; documenta esa limitación sin inventarle un backend.

Minimiza artefactos de depuración públicos que no sean necesarios; conserva símbolos/mapas privados para diagnóstico cuando corresponda. Ofuscación y reducción de metadatos pueden dificultar análisis, pero no sustituyen autorización ni hacen confidenciales claves incluidas en un binario. [OWASP resiliencia][S62], [Flutter obfuscation][S08].

**Aceptación:** al saltarse la interfaz y modificar datos del cliente, el servidor no concede privilegios, cobros, créditos, datos o efectos indebidos. El informe distingue resistencia al análisis, protección de secretos y autorización; no promete que el código distribuido sea irrecuperable.
