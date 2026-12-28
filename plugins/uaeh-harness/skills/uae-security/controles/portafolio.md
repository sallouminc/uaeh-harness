# Portafolio y ciclo de vida
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-34 — Aislamiento entre proyectos y ambientes

**Prioridad:** P0 si hay acceso cruzado indebido; P1 para la configuración preventiva. **Aplica:** recursos privados y servicios compartidos.

Asigna identidades runtime y permisos limitados por proyecto y ambiente. No reutilices una credencial administrativa universal en todas las aplicaciones. Evalúa permisos efectivos, herencias, capacidad de asumir roles y políticas de recursos; nombres distintos de secretos o carpetas no crean aislamiento.

Separa cuentas/proyectos cloud cuando el impacto lo justifique; una separación lógica en recursos compartidos requiere controles probados. Las cuentas cloud separadas pueden aportar límites útiles de seguridad y operación, pero no neutralizan por sí mismas a un administrador con privilegios sobre ambas. [AWS: múltiples cuentas][S72].

Incluye bases, buckets, cachés, vectores, colas, logs, copias y proveedores externos. Deriva el contexto de proyecto/organización de una identidad validada o autorización explícita; un `projectId` del cliente sólo puede seleccionar entre recursos permitidos. Los prefijos de objetos o claves ayudan a organizar, pero necesitan autorización efectiva. Aísla CI, runners y credenciales de publicación para que un repo no despliegue otro sin una relación administrativa deliberada. Los límites dentro de servicios compartidos necesitan las mismas comprobaciones de ámbito en cada vía. [OWASP multitenencia][S70].

**Aceptación:** la identidad runtime o CI de Proyecto A no lee, escribe ni administra Proyecto B fuera de los permisos documentados. Una integración aprobada conserva su función mínima. Registra las cuentas maestras y servicios comunes que aún pueden afectar a ambos, junto con su protección y recuperación.

## CTRL-41 — Proyectos pausados, reemplazados o retirados

**Prioridad:** P1; P0 para exposición vigente. **Aplica:** recursos que quedan fuera del uso principal o cambian de propietario.

Identifica APIs antiguas, previews, buckets, cuentas de prueba, dominios, DNS, webhooks, tareas programadas, paquetes, apps publicadas y claves que sobreviven. Retirar el frontend no revoca accesos al backend. Deshabilita o restringe las entradas innecesarias dentro del alcance autorizado y retira referencias DNS/hosting de forma coordinada para evitar recursos abandonados reclamables por terceros.

Antes de eliminar o revocar, comprueba consumidores, obligaciones confirmadas, conservación de datos y dependencias con otros proyectos. Prepara migración, exportación autorizada, comunicación interna y reversión cuando corresponda. No borres información por una política inventada ni ejecutes cambios destructivos sin autorización vigente.

Si hay usuarios con versiones antiguas, define fin de soporte y compatibilidad mínima comprobable. Revoca credenciales y rutas de recuperación obsoletas, así como el acceso de excolaboradores; conserva los mecanismos de recuperación necesarios para los datos, cuentas y obligaciones que permanezcan activos. Evita que una restauración reactive autorizaciones retiradas sin revisión.

**Aceptación:** el inventario identifica recursos residuales y su tratamiento. Los accesos retirados dejan de funcionar, las dependencias legítimas preservadas funcionan y los datos sujetos a conservación mantienen acceso y protección autorizados.
