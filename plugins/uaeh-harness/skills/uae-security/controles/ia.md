# Inteligencia artificial
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-27 — IA: instrucciones, datos y salida

**Prioridad:** P0 para acceso/acciones sensibles; P1 para robustez. **Aplica:** chat, generación, OCR o modelos integrados.

Trata prompts de usuarios, documentos, OCR, páginas, correos y resultados de herramientas como entradas no confiables. Separa instrucciones del sistema y datos, pero no consideres esa separación una garantía. RAG y fine-tuning no eliminan por sí mismos la inyección de instrucciones. La protección decisiva debe limitar qué datos recibe el modelo y qué efectos puede producir. [Prompt Injection][S35].

No entregues llaves, credenciales ni datos no autorizados al contexto. Revisa trazas e historial; minimiza contenido enviado al proveedor. Valida esquemas de salida, rangos y referencias. No ejecutes texto generado como SQL, shell o código. Sanitiza HTML/Markdown y controla URLs/imágenes remotas que puedan exfiltrar información. [Output Handling][S36], [Sensitive Disclosure][S37].

**Aceptación:** instrucciones adversarias en documentos sintéticos no obtienen secretos ni datos ajenos ni efectos fuera de autorización. Evalúa efectos reales, no sólo si el modelo responde que se niega. Aplica también límites de CTRL-11.

## CTRL-28 — Herramientas IA y acciones autorizadas

**Prioridad:** P0. **Aplica:** function calling, agentes o MCP del producto.

Las herramientas deben ser estrechas y tipadas: por ejemplo, consultar comisiones autorizadas o crear un borrador clínico. Evita SQL libre, shell y acceso general a archivos/red. La herramienta verifica identidad, permisos, objeto, campos y condiciones de negocio en cada invocación; el modelo no suministra la autoridad efectiva.

Para acciones de alto impacto que requieran confirmación, muestra el contenido concreto y vincula la aprobación a actor, operación, recurso, versión de argumentos, vencimiento y uso único. Una aprobación anterior de otro contenido no es válida. Añade idempotencia y auditoría. [Excessive Agency][S38].

En MCP remoto valida audiencia, scopes y contexto del usuario; no aceptes tokens de otro servicio ni reenvíes un token como sustituto de autorización propia. Revisa descubrimiento OAuth y callbacks frente a SSRF. [MCP Security][S40].

**Aceptación:** parámetros manipulados no cambian tenant/actor; una herramienta no registrada falla; modificar el contenido después de aprobarlo invalida la operación; repetirla no duplica el efecto.

## CTRL-29 — RAG, embeddings e historial

**Prioridad:** P0. **Aplica:** recuperación de información o memoria persistente de IA.

Autoriza antes de entregar fragmentos al modelo. Define alcance en fuentes, ingestión, índices, chunks, metadatos, historial, caches, citas y exportaciones. No basta añadir un filtro de organización después de recuperar datos que el modelo ya vio.

Conserva origen, permisos, versión y estado de cada documento. La revocación o eliminación debe propagarse a los derivados según una política comprobable. Valida fuentes y cambios para reducir contaminación de conocimiento; el texto recuperado conserva condición de dato no confiable.

Los embeddings no deben tratarse como datos anónimos por defecto. Si se comparte infraestructura entre clientes, demuestra aislamiento; no reutilices conversaciones, contexto o memoria de otro usuario. [Vector and Embedding Weaknesses][S39].

**Aceptación:** un usuario de A no recupera información de B mediante texto similar, ID de cita, historial o URL directa. Un documento cuyo acceso se revocó deja de aportar fragmentos dentro del plazo definido.

## CTRL-43 — Privacidad de conversaciones, memorias y compartición de IA

**Prioridad:** P0 si hay secretos/datos sensibles expuestos; P1 para prevención y limpieza. **Aplica:** productos con conversaciones, cuentas IA usadas para el proyecto o recursos conversacionales compartidos.

Debe existir un proceso de privacidad conversacional con inventario, plan, ejecución dentro del alcance autorizado y verificación. Separa enlaces compartidos, historial, memorias, archivos, artefactos, entrenamiento y retención: desactivar uno no demuestra que desaparecieron los demás. El inventario y sus recibos mínimos no deben convertirse en otra copia de las conversaciones.

En las aplicaciones propias, impón autorización por propietario/proyecto y eliminación de derivados según la política de datos. En cuentas personales de proveedores, usa las capacidades oficiales verificadas para ese plan/cuenta y registra los pasos que requieran interfaz. Una clave de API de inferencia no implica permisos sobre el historial personal de ChatGPT o Claude.

Retirar un enlace impide acceso futuro por ese mecanismo; no retira copias previas de terceros. Borrar chats tampoco acredita eliminación de memorias o archivos asociados. [Compartición ChatGPT][S86], [memoria ChatGPT][S89], [compartición Claude][S93], [memoria Claude][S96].

**Aceptación:** T-53/T-54 demuestran privacidad y borrado en el alcance controlable, con estados separados para acceso revocado, eliminación solicitada/verificada, retención pendiente y capacidad no disponible. No se declara “sin rastro”, borrado físico remoto comprobado ni ausencia de copias ajenas sin evidencia.
