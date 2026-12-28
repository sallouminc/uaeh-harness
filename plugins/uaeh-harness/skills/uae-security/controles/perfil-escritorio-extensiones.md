# Perfil: Escritorio, aplicaciones locales y extensiones
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Identifica procesos, renderizadores, permisos del SO, IPC, protocolos personalizados, servicios en loopback, extensiones y actualizadores. Una aplicación local puede necesitar proteger archivos frente a otros usuarios/procesos sin poder ocultar su lógica al propietario del equipo.

- Separa contenido no confiable de operaciones privilegiadas. En Electron, si existe, verifica `contextIsolation`, sandbox y ausencia de integración Node en contenido remoto; expón sólo métodos específicos mediante el puente. Valida emisor, argumentos y autorización de cada IPC; no expongas objetos con acceso genérico al sistema. [Electron Security][S73].
- No consideres `localhost` una credencial. Un servicio local debe limitar interfaz/orígenes según su uso y autenticar operaciones sensibles; evaluar otros procesos y páginas web capaces de alcanzarlo. Un origen permitido por CORS no autoriza por sí mismo la operación.
- Valida rutas, enlaces profundos y esquemas; evita comandos de shell construidos con datos no confiables. Exige interacción/permisos adecuados para acceso a archivos, micrófono, cámara o integración externa cuando aplique.
- En extensiones, limita permisos de host y capacidades. Valida origen y esquema de mensajes; no dejes que contenido de una página invoque directamente funciones privilegiadas.
- Protege secretos con mecanismos de la plataforma cuando existan; explica sus límites frente a una sesión/dispositivo comprometidos. Minimiza datos locales y limpia cachés según la política real.
- Aplica CTRL-38 al instalador y actualizador; conserva mecanismos de exportación/recuperación legítimos. No traslades una app offline a un servicio remoto sólo para marcar controles como cumplidos.

**Pruebas mínimas:** T-24, T-39 y T-43; T-21 y T-42 según persistencia, sincronización y distribución observadas.
