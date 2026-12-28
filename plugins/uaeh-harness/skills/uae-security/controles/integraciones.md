# Integraciones y destinos de salida
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-13 — Webhooks, eventos y trabajos asíncronos

**Prioridad:** P0 para eventos con efectos sensibles. **Aplica:** integraciones y colas.

Verifica firma/autenticación según el protocolo exacto del proveedor y conserva el cuerpo original cuando sea necesario. No reemplaces esa verificación por una URL secreta o una IP. Valida antigüedad si el protocolo la incluye de forma autenticada; contempla rotación de secretos.

Deduplica de manera persistente y atómica; no asumas orden de llegada. Confirma éxito al emisor cuando el evento válido quede aceptado de forma duradera. Los efectos deben ser idempotentes, con reintentos acotados y cola de fallos gestionable. Un evento firmado aún necesita validación de negocio y asociación a la cuenta correcta.

Autentica productores y consumidores de colas; limita quién publica trabajos privilegiados. Para jobs iniciados por usuarios conserva la identidad y alcance de forma confiable, y revalida los permisos que puedan haber cambiado. [Webhooks][S23].

Distingue una acción delegada pendiente de un evento de negocio ya autorizado y confirmado. Define qué cambios de permisos invalidan cada clase. Cerrar sesión o dar de baja al solicitante no debe cancelar automáticamente obligaciones ya confirmadas que corresponde completar a una identidad de servicio.

**Aceptación:** firma falsa, cuerpo modificado y evento no autorizado no producen efectos; duplicados concurrentes y orden invertido no corrompen el estado. Un reinicio entre aceptación y procesamiento no pierde el evento.

## CTRL-17 — SSRF y destinos de salida

**Prioridad:** P0 cuando existe acceso de servidor a destinos controlados por entradas. **Aplica:** importadores, previsualizaciones, fetch, OCR remoto y herramientas IA.

Evita URLs arbitrarias si bastan identificadores de servicios conocidos. Para conexiones externas permitidas, valida esquema, destino, puertos y direcciones resueltas IPv4/IPv6. Bloquea acceso indebido a loopback, redes privadas, link-local y metadatos de infraestructura. Conserva las conexiones internas legítimas mediante políticas separadas y explícitas.

Desactiva redirects automáticos o valida cada salto. Evita diferencias entre la IP validada y la usada al conectar, incluida la variación DNS; conserva validación TLS correcta del host. Apoya el control en un componente mantenido y reglas de salida de red, no sólo en regex.

Limita tiempo, bytes descargados y respuestas descomprimidas. No reenvíes cookies o credenciales a destinos externos. [SSRF][S27].

**Aceptación:** los casos de loopback, privado, IPv6, metadatos y redirect a destino prohibido se bloquean en un laboratorio; no consultes metadatos reales como prueba.
