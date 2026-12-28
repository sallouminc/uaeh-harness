# Abuso y negocio
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-11 — Límites de abuso, recursos y gasto

**Prioridad:** P0 si hay consumo público ilimitado costoso; P1 en el resto. **Aplica:** servicios accesibles.

Combina límites por operación, identidad y organización con señales de red cuando correspondan. Considera NAT compartido y usuarios legítimos. Usa contadores atómicos compartidos o controles equivalentes si hay múltiples instancias. Configura la confianza en proxies según topología real.

Limita además payload, página, lote, complejidad GraphQL, duración, CPU/memoria, concurrencia, colas, reintentos y llamadas externas. En IA limita tokens, herramientas, pasos y costo acumulado. Reserva cuota antes de trabajos caros y reconcilia su consumo; una alerta de facturación no constituye un tope de gasto.

Define respuestas `429`/reintento y comportamiento ante caída del limitador. Para escrituras sensibles y operaciones caras, evita acceso ilimitado si éste falla; preserva lecturas críticas mediante una degradación expresamente diseñada. Los límites numéricos se calibran por proyecto. [API4][S05], [Stores][S44], [Express proxies][S43].

**Aceptación:** dos instancias comparten cuota; cambios de IP/cabeceras no permiten consumo indefinido; cargas largas, cancelaciones y caída del almacén siguen la política definida.

## CTRL-12 — Integridad de negocio, concurrencia e idempotencia

**Prioridad:** P0 en importes, aprobaciones y registros clínicos. **Aplica:** cambios con consecuencias de negocio.

Calcula en servidor los valores y transiciones que le corresponden. Valida pertenencia, estado actual, moneda, rango y versión de reglas. Para dinero usa unidades enteras o decimal preciso y una política de redondeo explícita.

Usa transacciones, restricciones únicas, control de versiones o bloqueos según el problema. Liga la idempotencia a actor/organización, operación y huella del payload: la misma clave con distinto contenido debe rechazarse. Asegura atomicidad entre el registro y los efectos de la misma transacción. Para efectos externos, combina entrega duradera e idempotencia documentada del receptor. Una outbox o cola por sí sola no impide duplicados remotos; si no hay deduplicación fiable, implementa conciliación y manejo de resultados inciertos. No prometas ejecución exactamente una vez sin evidencia del flujo completo.

No confíes en deshabilitar un botón. Conserva trazabilidad de correcciones y transiciones; una nota validada o un movimiento confirmado no se sobrescribe silenciosamente. Estos son invariantes propuestos que deben concretarse con el dominio real. [Transaction Authorization][S24].

**Aceptación:** solicitudes simultáneas y reintentos no duplican comisiones, cobros o validaciones. Un cambio de versión produce conflicto controlado y no pierde la actualización anterior.

## CTRL-40 — Efectos externos y operaciones de alto impacto

**Prioridad:** P0 para una operación indebida; P1 para prevención. **Aplica:** pagos, reservas, créditos, cambios clínicos, automatizaciones e integraciones con efectos relevantes.

Identifica la autoridad de cada transición y el límite de daño: actor, proyecto, recurso, importe/cantidad, moneda, destinatario, estado, vigencia y permiso. Para acciones que requieran confirmación, vincúlala a esos datos exactos y a una versión; una confirmación genérica no autoriza cambios posteriores. Aplica límites de gasto, concurrencia y alcance antes del efecto.

Usa credenciales de sólo lectura cuando la función sea informativa. El endurecimiento no debe agregar capacidad de trading, retiros, custodia, envíos masivos ni nuevas funciones clínicas. En una aplicación informativa, se contrasta el alcance informativo documentado con el producto actual y se mantiene esa restricción salvo requisitos explícitos de producto.

Las respuestas ambiguas de un proveedor necesitan conciliación: un timeout no demuestra que una acción no ocurrió. Usa idempotencia del proveedor cuando exista y una identidad persistente de operación. Si no puede garantizarse la repetición segura, conserva estado incierto y resuélvelo antes de reenviar. Aplica perfiles 6.7/6.8 y CTRL-12/13.

**Aceptación:** manipular destino, importe, rol o proyecto no modifica la operación autorizada. Concurrencia, eventos repetidos y timeout no generan efectos duplicados indebidos. Se demuestra el comportamiento permitido y la contención proporcional sin interrumpir obligaciones ya confirmadas.
