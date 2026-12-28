# Cliente móvil y distribución
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-18 — Aplicación móvil y funcionamiento offline

**Prioridad:** P0 para secretos/datos expuestos; P1 en endurecimiento. **Aplica:** Flutter y otras apps móviles.

Trata el binario y el dispositivo como entornos donde el cliente puede ser inspeccionado o alterado. Mantén secretos privilegiados y decisiones de acceso en servidor. La ofuscación de Flutter no cifra recursos ni impide ingeniería inversa. [Flutter][S08].

Usa almacenamiento protegido por el sistema para credenciales que deban persistir; verifica qué cubre realmente el plugin elegido y cómo interactúa con backups. Minimiza datos offline, cifra lo que lo requiera y separa cachés por usuario/organización. Diseña caducidad, retirada de acceso y sincronización con conflictos.

Controla exposición en notificaciones, portapapeles, logs, crash reporting, capturas/vista reciente y WebViews según sensibilidad. Biometría, detección de root y attestation son capas adicionales. El certificate pinning sólo se incorpora si existe plan de rotación y recuperación. [MASVS][S11].

**Aceptación:** cambiar de cuenta no revela datos anteriores; un enlace profundo no omite controles; una app modificada no logra una operación prohibida. Documenta que la revocación remota no borra instantáneamente un equipo desconectado.

## CTRL-37 — Integridad de la app y señales del dispositivo

**Prioridad:** P1 o P2 según abuso e impacto. **Aplica:** plataformas con mecanismos de integridad/attestation y una necesidad demostrada.

Evalúa Play Integrity, App Attest o el mecanismo oficial de la plataforma como señales adicionales. Verifica en servidor la identidad esperada de la aplicación, integridad y vinculación a la solicitud/desafío, frescura y protección contra repetición según la modalidad del proveedor. No equipares un resultado válido con identidad del usuario, membresía, permiso de negocio o ausencia absoluta de compromiso. [Play Integrity][S63], [App Attest][S64].

Define por operación el comportamiento ante incompatibilidad, caída, cuota o resultado adverso: observación, restricción de funciones de mayor riesgo, autenticación adicional o rechazo controlado. El cliente no puede elegir un modo menos protegido enviando `unsupported=true`. Si existe una vía compatible con dispositivos sin attestation, debe tener autorización y límites propios y no conceder los privilegios reservados a una comprobación ausente. Evita bloqueos indiscriminados de usuarios legítimos sin una evaluación previa de compatibilidad.

Antidepuración, detección de root/jailbreak y ofuscación son capas eludibles. El pinning de certificados sólo se activa con justificación, transportes identificados, claves de respaldo, rotación y recuperación probadas; nunca con un fallback que acepte cualquier certificado. [Pinning][S66].

**Aceptación:** resultado falso, vencido, de otra app/solicitud o repetido no supera una comprobación requerida. Un resultado válido no permite leer datos ajenos. Se prueba la política de indisponibilidad y, si aplica, la rotación de pinning con TLS aún validado.

## CTRL-38 — Distribución, firma y actualizaciones

**Prioridad:** P1; P0 ante una actualización manipulada aceptada en un canal privilegiado. **Aplica:** apps distribuidas, extensiones, instaladores, contenedores y actualizadores propios.

Usa el mecanismo de firma y distribución oficial apropiado para la plataforma. Protege claves de publicación y credenciales de tiendas/registries con permisos mínimos y recuperación documentada. Vincula el artefacto publicado con la fuente y el proceso verificados; separa prueba y producción. [Firma Android][S65], CTRL-24/25.

Cuando exista actualizador propio, valida autenticidad e integridad del manifiesto y artefacto con una raíz de confianza protegida; un hash obtenido del mismo canal manipulable no demuestra procedencia. Comprueba aplicación, canal, plataforma y versión. Define una política de retroceso que no reinstale silenciosamente una versión vulnerable y permita una recuperación autorizada. No inventes criptografía ni un protocolo de actualizaciones si la plataforma ya los ofrece.

La firma protege la aceptación en el canal definido. No demuestra que sea imposible analizar el binario, instalar una variante fuera de ese canal en un dispositivo controlado o atacar una cuenta de publicación comprometida.

**Aceptación:** el canal oficial rechaza artefactos alterados, firmantes no autorizados y versiones incompatibles según su política. Una actualización válida, la rotación prevista de claves y una recuperación autorizada conservan datos y funcionalidad; las afirmaciones se limitan al canal realmente probado.
