# Operación, construcción y despliegue
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-25 — CI/CD y cadena de despliegue

**Prioridad:** P0 si expone credenciales privilegiadas; P1 en endurecimiento. **Aplica:** pipelines y repositorios compartidos.

Usa permisos mínimos por job. En GitHub Actions fija acciones externas a un SHA completo verificado, manteniendo un proceso de actualización. No ejecutes código no confiable de un PR con secretos o privilegios mediante `pull_request_target`, `workflow_run` u otro flujo privilegiado. Aísla runners y caches según confianza.

Trata títulos, ramas y cuerpos de PR como datos; no los interpoles como shell ejecutable. Protege cambios a workflows, reglas, políticas y código de autorización mediante revisión adecuada. Configura checks requeridos en la plataforma cuando el alcance lo permita. [GitHub Secure Use][S31], [CI/CD][S34].

Prefiere OIDC y credenciales efímeras para cloud. Restringe identidad, audiencia, repositorio, workflow y ambiente según claims reales del proveedor; no copies políticas de confianza antiguas sin verificarlas. Despliega el artefacto probado e identifica commit/digest. [OIDC][S32].

**Aceptación:** un PR externo no recibe secretos; una identidad de otro repositorio/ambiente no obtiene credenciales; un fallo de seguridad bloquea efectivamente la promoción configurada.

## CTRL-26 — Infraestructura, ambientes y cuentas propietarias

**Prioridad:** P0 para privilegios/exposición; P1 en gestión. **Aplica:** despliegues e integraciones.

Separa producción de desarrollo y pruebas: identidades, bases, buckets, claves y datos. Valida configuración al iniciar; falta de secretos/políticas obligatorias no debe activar valores inseguros por defecto. Deshabilita debug y emuladores en releases reales.

En contenedores aplica usuario sin privilegios, capacidades mínimas, restricciones de recursos y filesystem de sólo lectura donde sea compatible. No montes el socket de Docker ni volúmenes del host sin necesidad justificada. En serverless revisa permisos de función, acceso entrante y destinos salientes equivalentes.

Incluye las cuentas que controlan Git, cloud, dominio, DNS, correo de recuperación y tiendas móviles: MFA, recuperación protegida, accesos nominales y baja de colaboradores. Detecta registros DNS huérfanos y renovaciones pendientes. Mantén configuración crítica versionada y revisa divergencias cuando haya acceso autorizado. [CI/CD][S34], [Secretos][S06].

**Aceptación:** una credencial de desarrollo no opera producción; el runtime no administra infraestructura; una configuración obligatoria ausente falla de forma controlada y se reporta.
