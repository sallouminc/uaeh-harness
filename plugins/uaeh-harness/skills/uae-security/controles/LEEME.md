# Catálogo de controles de seguridad

43 controles (`CTRL-01` a `CTRL-43`), 54 casos de aceptación (`T-01` a `T-54`) y perfiles técnicos.
La auditoría lo carga por partes: solo lo que aplica al proyecto auditado. No es una lista exhaustiva
de ataques ni una garantía; un porcentaje de casos aprobados no es un porcentaje de seguridad.

- `indice.json`: controles (prioridad, capacidades que los activan, pruebas, archivo) y perfiles.
- `pruebas.json`: caso mínimo y resultado exigido de cada `T-NN`.
- `*.md` y `perfil-*.md`: texto de cada control y de cada perfil. `fuentes.md`: referencias `[Sxx]`.

`CTRL-NN` identifica un control; `SEC-NNN` identifica un hallazgo.

## Estados por control (se registran por separado)

- Aplicabilidad: `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`.
- Implementación: `EXISTENTE`, `IMPLEMENTADO`, `PARCIAL`, `PENDIENTE_EXTERNO` o `PENDIENTE`.
- Verificación: `APROBADO`, `FALLIDO` o `NO_VERIFICADO`, indicando entorno.

`IMPLEMENTADO` con `NO_VERIFICADO` no equivale a cerrado. Desconocido no equivale a no aplicable.
No encontrar un servicio en la carpeta inspeccionada no demuestra que no exista fuera. Una excepción
requiere responsable humano, alcance, mitigación, vencimiento y aceptación explícita; un agente no
puede autoaceptarla.

## Prioridades

| Prioridad | Significado | Tratamiento |
| --- | --- | --- |
| P0 | Exposición grave o barrera esencial ausente: secretos utilizables expuestos, acceso cruzado, permisos administrativos indebidos, modificación financiera o clínica sin autorización, código arbitrario, almacenamiento privado público. | Contener dentro del alcance autorizado y corregir antes de una nueva liberación que exponga ese riesgo. Con indicios de abuso activo, iniciar también CTRL-32. |
| P1 | Requisito para operar de forma controlada: sesiones, límites, logs, dependencias, restauración, CI y protecciones aplicables. | Completar y verificar antes de ampliar exposición o usar datos sensibles reales. |
| P2 | Mejora adicional con beneficio dependiente del contexto. | Implementar cuando el riesgo lo justifique; registrar costo, operación y mantenimiento. |

La prioridad de un hallazgo depende del caso observado. No se apaga unilateralmente un servicio en uso:
se prepara una contención compatible con la continuidad y el alcance autorizado.

## Preparación de las pruebas

- Fixtures ficticios: organización A (usuario A1, compañero A2, administrador acotado), usuario B1,
  un usuario dado de baja y un actor anónimo. Con cuentas individuales: dos propietarios y los roles reales.
- Entre productos: Proyecto P y Proyecto Q (distintos de A/B), identidades runtime y CI limitadas, un
  usuario solo de P y otro legítimo en P/Q. Nunca una cuenta maestra como identidad runtime.
- Solo entornos de prueba autorizados; lo no accesible queda `NO_VERIFICADO`.
- Cada grupo de rechazos lleva al menos un caso permitido, con decisiones de autorización reales.
- En cada rechazo se comprueba respuesta, estado persistido y efectos secundarios.

## Bloqueantes

Acceso no autorizado, fuga de datos sensibles, secreto privilegiado vigente expuesto, ejecución
arbitraria o violación de invariantes críticos confirmados.

## Qué no incluye el catálogo

- El plan automático de escaneo y parches, las métricas y cadencias de revisión, y la herramienta de
  privacidad de conversaciones (salvo lo que dice CTRL-43).
- La puerta de liberación, la lista de entregables y los perfiles de proyectos concretos.
