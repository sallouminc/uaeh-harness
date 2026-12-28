# Perfil: Flutter / móvil
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Comprueba `pubspec.yaml`, plugins, configuración Android/iOS, flavors, persistencia y build release. No cambies la tecnología del proyecto para introducir estos controles.

- Clasifica configuración pública y secretos; no debe haber credenciales privilegiadas en el cliente; cuando se necesiten, deben quedar tras un endpoint backend con autorización/costo acotado.
- Comprueba el almacenamiento de tokens en plataformas reales, backups y cierre/cambio de cuenta.
- Revisa `.env` empaquetados, assets, logs, errores de red, analytics y notificaciones.
- Valida deep links, WebViews y permisos de plataforma; aplica la política offline de CTRL-18.
- Inspecciona el artefacto release de prueba y demuestra que alterar valores locales no cambia la autorización del servidor.

La confidencialidad de un secreto no puede depender de `--obfuscate` o de un valor inyectado al compilar. [Flutter][S08], [MASVS][S11].
