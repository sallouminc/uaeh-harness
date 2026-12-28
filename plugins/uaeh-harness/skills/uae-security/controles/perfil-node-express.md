# Perfil: Node.js / Express
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Confirma versión de Node, Express, modo ESM/CommonJS, middleware y librerías ya presentes. Se verifica que identidad, políticas, validación, límites y error handling estén en los componentes existentes o en módulos pequeños según la organización del repo.

- Conserva la ruta de webhooks con body original antes del parser que lo transforme; limita bytes también en esa ruta.
- Configura límites de body y timeouts antes de trabajo costoso. Ordena middleware según necesidad: límites básicos de red, autenticación, cuotas del actor, validación y autorización antes del efecto.
- Ajusta `trust proxy` a la topología comprobada y usa store compartido para cuotas en múltiples instancias. Un contador en memoria puede servir para desarrollo, pero no acredita una cuota global.
- Configura cookies, CSRF, CORS, cabeceras y errores según los flujos observados; conserva contratos legítimos de API.
- Propaga cancelación y límites a consultas, fetch y procesamiento de archivos cuando los componentes lo soporten.
- Se ejecutan pruebas de integración contra los routers reales y la persistencia de prueba. Revisa rutas alternativas, workers y handlers que no pasan por el router principal.

Fuentes: [Express][S42], [Proxies][S43], [Stores][S44], [Webhooks][S23].
