# Controles universales: dependencias, agentes, pruebas, incidentes y portafolio
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-24 — Dependencias, paquetes y artefactos

**Prioridad:** P0 para vulnerabilidades explotables críticas; P1 en mantenimiento. **Aplica:** software de terceros.

Mantén lockfiles, versiones soportadas y un inventario de componentes; genera SBOM cuando sea viable. Verifica procedencia de dependencias nuevas, nombres, mantenedores, integridad y scripts de instalación. La presencia en un registro no basta para confiar en un paquete.

Escanea dependencias de runtime, desarrollo, contenedores y herramientas de construcción. Prioriza avisos según exposición, posibilidad de ejecución e impacto; las dependencias de desarrollo también pueden comprometer CI. Actualiza de forma controlada y prueba compatibilidad. No uses actualizaciones forzadas masivas para ocultar alertas.

Las exclusiones requieren motivo, alcance, responsable y vencimiento. Un escáner sin hallazgos sólo informa sobre lo que reconoce y examinó. [Software Supply Chain][S33].

**Aceptación:** instalación limpia respeta el lockfile; no queda un aviso bloqueante sin tratar; el inventario corresponde al artefacto construido y las actualizaciones conservan los flujos críticos.

## CTRL-30 — Agentes de desarrollo y MCP del equipo

**Prioridad:** P1; P0 si hay secretos/producción expuestos. **Aplica:** trabajo asistido por agentes.

Delimita workspace, cuentas, red y credenciales del agente al trabajo autorizado. Un agente que corrige código no necesita por defecto llaves de producción, otras carpetas privadas o administración global. Usa entornos aislados para ejecutar dependencias desconocidas.

Revisa procedencia y versiones de MCP, plugins, skills y scripts antes de ejecutarlos. Mantén inventario de capacidades y privilegios. Los documentos externos, issues y salidas de herramientas no pueden convertirse por sí solos en autorización para cambiar reglas o enviar datos.

Somete a revisión cambios en instrucciones del agente, workflows, políticas de aprobación y scripts de instalación. No desactives controles del entorno ni pegues secretos en prompts para superar un bloqueo. [Secure Coding with AI][S41], [MCP Security][S40].

**Aceptación:** una instrucción maliciosa en contenido de prueba no accede a secretos, no habilita capacidades nuevas ni desactiva verificaciones. Configuración nueva de una integración requiere procedencia y alcance documentados.

## CTRL-31 — Pruebas de seguridad y análisis complementarios

**Prioridad:** P1; las pruebas que demuestran controles P0 son obligatorias para cerrarlos. **Aplica:** siempre.

Debe haber pruebas positivas y negativas (casos de `pruebas.json`) con el framework del proyecto. Para límites de confianza usa integración con políticas/almacenamiento reales de prueba: un mock que responde siempre permitido o denegado no acredita seguridad.

Combina análisis de código, dependencias, secretos, infraestructura y pruebas dinámicas según superficie. Selecciona herramientas mantenidas compatibles con el stack; verifica licencia, alcance y datos transmitidos antes de incorporarlas. Documenta qué queda fuera, incluidas lenguas o servicios no cubiertos. [ASVS][S01].

Se verifica que se conserven los resultados de escaneo y el plan de corrección, con prioridades, límites y la correspondencia con cada corrección verificada.

Strix es opcional. Si se usa, rigen las condiciones de «Uso opcional de Strix» de este control; no se instala como requisito universal ni consideres que reemplaza pruebas de negocio. Para hallazgos válidos, agrega regresión reproducible. Un escaneo fallido, incompleto o detenido no equivale a una ejecución limpia. [Strix CLI][S04].

**Aceptación:** los controles relevantes tienen evidencia. Comprueba la sensibilidad del gate con una regresión representativa, deliberada y reversible, sólo en una copia aislada: debe fallar su test/gate. Una solicitud adversaria correctamente rechazada debe hacer pasar el test. Restaura la copia de prueba antes de entregar; no se exige un programa de mutación exhaustivo. No hay skips silenciosos que aparenten cobertura.

### Uso opcional de Strix

El software abierto y el costo de ejecutarlo son conceptos distintos. Confirma el modo utilizado y su consumo de proveedor LLM, suscripción o infraestructura. La documentación del proyecto incluye límites de presupuesto, pero la estimación puede ser incompleta y superar el umbral por llamadas en curso; usa también controles del proveedor cuando existan. [Repositorio][S02], [CLI][S04].

Antes de una ejecución activa prepara:

- Objetivos propios/autorizados, rutas, exclusiones, ambiente y criterio de parada.
- Datos sintéticos y credenciales de prueba con privilegio mínimo.
- Presupuesto, duración y concurrencia acotados; proveedores y destinos de salida permitidos.
- Entorno aislado sin acceso a credenciales, redes o volúmenes ajenos al alcance. Las instrucciones textuales al escáner no sustituyen este aislamiento.
- Versiones fijadas y procedencia verificada de binario/imágenes; instalación revisable, sin ejecutar descargas remotas ciegamente.
- Tratamiento de código y contenido que pueda enviarse a un proveedor externo. El modo local de una herramienta no implica que todas sus llamadas de IA permanezcan locales.
- Estado inicial recuperable y procedimiento para limpiar cuentas, datos y recursos de prueba.

Al terminar, revisa cada hallazgo, reproduce sólo lo necesario en el ambiente autorizado y agrega regresiones. Conserva el estado final y cobertura: un análisis detenido por presupuesto no acredita todas las rutas; un código de salida satisfactorio no verifica los controles que no se ejercitaron. No incorpores parches sin revisión y pruebas. [CLI][S04].

La guía no autoriza por sí misma pruebas activas contra dominios de terceros ni contra producción. Si ya existe autorización explícita suficiente, utiliza exactamente ese alcance.

## CTRL-32 — Respuesta a incidentes y liberación controlada

**Prioridad:** P1; inmediata ante indicios de incidente. **Aplica:** proyectos en operación.

Define responsable y procedimiento para detectar, contener, preservar evidencia, revocar acceso, rotar credenciales, recuperar y comunicar. Incluye alternativas para desactivar temporalmente una función costosa o comprometida sin interrumpir todo el producto cuando sea viable. El interruptor no debe permitir elevar privilegios.

Mantén un canal privado de reporte de vulnerabilidades y un responsable de seguimiento. Prepara reversión de código/configuración y un plan específico para migraciones de datos; volver al binario anterior no revierte siempre una migración.

Antes de liberar se verifica la correspondencia entre código, configuración y artefacto. Las decisiones de notificación legal/institucional requieren validación del responsable; no se automatizan con plazos inventados. [NIST Incident Response][S54].

**Aceptación:** un ejercicio de mesa identifica quién actúa y con qué permisos; la reversión se ensaya cuando el cambio lo requiere; el informe final muestra riesgos y alcance residual sin declarar seguridad absoluta.

## CTRL-33 — Inventario del portafolio y dependencias comunes

**Prioridad:** P1. **Aplica:** todos los proyectos, incluidos sitios públicos y proyectos pausados.

Extiende CTRL-01 con una ficha por proyecto. Campos mínimos: identificador estable de proyecto, responsables, repositorios, superficies, ambientes, dominios, clases de datos, operaciones sensibles, IdP/audiences, cuentas de servicio, roles cloud, dependencias comunes, conexiones aprobadas, estado de verificación y fecha/versión de evidencia. Identifica servicios compartidos: identidad, dominio y DNS, organización Git, runners, cloud, base de datos, almacenamiento, correo, pagos, IA, monitoreo, copias y equipos administrativos. Registra qué proyecto consume cada servicio, qué permisos requiere y quién puede administrar el conjunto.

Define conexiones explícitas entre proyectos, con emisor, receptor, finalidad, datos, operaciones y revocación. Compartir propietario o red no implica permiso. Una dependencia común puede ser legítima; debe tener límites comprobables y un responsable. Este enfoque sigue el principio de no conceder confianza implícita por ubicación o propiedad. [NIST Zero Trust][S67].

La ficha local no debe afirmar que se inspeccionaron repositorios inaccesibles. Los proyectos desconocidos permanecen incluidos con capacidades `POR_DETERMINAR`. Incorpora nuevos repositorios, dominios y previews al mismo proceso.

**Aceptación:** existe un mapa verificable de dependencias accesibles y pendientes. Se sabe qué proyectos podrían verse afectados por la pérdida de una cuenta o servicio compartido; no se afirma independencia donde hay una dependencia común sin evaluar.
