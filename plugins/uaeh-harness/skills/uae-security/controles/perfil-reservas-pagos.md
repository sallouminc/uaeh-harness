# Perfil: Reservas, pagos, saldos y conexiones financieras
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Activa sólo las partes correspondientes a funciones existentes. Un registro de comisiones, una simulación o un informe financiero no implica que el producto cobre, custodie dinero ni ejecute órdenes.

**Cobros y suscripciones.** Prefiere la integración alojada/tokenizada del proveedor para que datos completos de tarjeta y códigos de seguridad no pasen por el servidor propio cuando el flujo lo permita. Esto reduce exposición; no acredita por sí solo cumplimiento de obligaciones. El backend fija precio, moneda, beneficiario/cuenta, pedido y derechos concedidos a partir de datos autorizados. Una redirección del navegador, un campo `paid` o una captura no confirman el pago. [Stripe Security][S75].

Valida webhooks con el cuerpo requerido por el proveedor y el secreto del ambiente/cuenta correctos. Relaciona evento, objeto del proveedor, pedido y proyecto; un evento auténtico de otra cuenta/pedido no paga el actual. Maneja duplicados, orden variable, estados intermedios, cancelaciones y conciliación. [Stripe Webhooks][S77].

**Reservas.** Conserva disponibilidad con transacciones/restricciones o un mecanismo equivalente. Si hay apartados temporales, define vencimiento y la carrera entre confirmación y expiración. No confirmes dos reservas sobre una capacidad única; tampoco inventes una restricción de exclusividad cuando el proveedor tenga capacidad múltiple legítima.

**Saldos, créditos internos y reembolsos.** Debe existir un registro trazable de movimientos y reglas de reversión; no aceptes el saldo del cliente. Define precisión, redondeo, moneda/unidad y límites según el dominio. Prueba consumo simultáneo, cobro parcial, reembolso repetido y suma reembolsada frente al importe permitido. Distingue crédito de consumo de la app, dinero y tokens de inferencia: no son intercambiables.

**Efectos externos.** Persiste identificadores de operación, estados y clave de idempotencia con alcance y payload coherentes. Confirma la semántica de idempotencia de la API concreta; la base local no hace exactamente una vez una llamada remota. Si la API no ofrece repetición segura, concilia antes de repetir ante resultados inciertos. [Stripe Idempotency][S76].

**Broker o cuenta externa.** Para análisis/importación utiliza sólo permisos de lectura. Verifica scopes y cuenta externa además de la autorización local; una conexión válida no permite mostrar la cartera de otro usuario. No incorpores trading ni retiros a un proyecto informativo. Sólo si la versión real ya contempla operaciones autorizadas, documenta límites por activo, cantidad, exposición, cuenta y vigencia, confirmación necesaria, sandbox, cancelación, conciliación y un interruptor con alcance definido. Las restricciones y revisiones correspondientes se registran sin inventar autorización regulatoria.

**Pruebas mínimas:** T-16/T-17 y T-44 a T-46 en los módulos existentes; operaciones autorizadas y denegadas deben comprobar también estado persistido y efectos en el proveedor de prueba.
