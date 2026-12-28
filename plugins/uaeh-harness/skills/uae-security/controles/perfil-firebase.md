# Perfil: Firebase / Firestore / Storage / Authentication
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Identifica proyectos, bases, funciones, buckets, reglas y accesos directos. Si hay Realtime Database, aplica y prueba sus reglas específicas además de Firestore; no asumas que comparten políticas.

| Vía | Barrera que debe demostrarse |
| --- | --- |
| Cliente → Firestore/Storage | Security Rules del servicio y autenticación cuando corresponda. |
| Backend/Admin SDK → datos | Autorización del backend y permisos IAM de la identidad de servicio. |
| App/dispositivo → servicio | App Check, si se incorpora, como capa adicional de attestation. |

**Firestore:** parte de denegación por defecto y modela cada operación. Controla campos de creación y cambios mediante mecanismos como `diff().affectedKeys()` compatibles con las reglas. Las lecturas de documentos son completas: para ocultar campos a ciertos actores, separa datos en documentos con políticas distintas o sirve una respuesta filtrada desde backend. [Campos][S45].

Las reglas no filtran silenciosamente los resultados de una consulta demasiado amplia. Diseña consultas compatibles y prueba listados, collection groups y agregados que use la app. Revisa reglas superpuestas que concedan acceso más amplio. [Consultas][S46].

**Backend:** el SDK administrativo omite las reglas de cliente. Cada endpoint debe comprobar actor, pertenencia, acción y objeto antes de usarlo. [Firestore][S21].

**Sesiones:** `verifyIdToken()` debe configurar la comprobación de revocación cuando la política la requiera; emitir una revocación no demuestra por sí solo que todos los accesos directos o JWT ya emitidos queden rechazados. Prueba backend y servicios directos por separado, e implementa comprobaciones de pertenencia/revocación en las rutas que lo necesiten. [Sesiones Firebase][S48].

**App Check:** evalúa compatibilidad, observa métricas y planifica enforcement. No sustituye a Auth ni a las Rules. Un token App Check válido no concede acceso a datos de otro usuario. [App Check][S49].

**Storage:** mantiene reglas independientes. Valida rutas, tamaño, operaciones y metadatos, completando análisis de bytes según CTRL-10. Revisa URLs con tokens de larga duración y mecanismos de revocación antes de almacenar documentos sensibles. [Storage][S50].

**Pruebas:** usa Emulator Suite con reglas explícitamente cargadas, fixtures y asserts de permiso/denegación. Haz que falten reglas o emulador produzca fallo, no conexión a producción. El emulador no certifica IAM ni la configuración cloud desplegada; exige evidencia externa para esos puntos. [Emulador][S47].
