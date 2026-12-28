# Perfil: Frontend web, sitios públicos y otros stacks
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Si se detecta Vite, se revisa qué variables se incluyen en el cliente; las `VITE_*` no deben contener secretos. En otros frameworks confirma sus mecanismos equivalentes en la documentación oficial de la versión observada. [Vite][S07].

Un sitio estático sin cuentas, datos privados o backend puede justificar que muchos controles no apliquen. Conserva los de suministro de software, contenido, dependencias, dominio, despliegue y secretos. Solo se exigen las capacidades que la arquitectura necesite.

Para Python, Go, Java, PHP, otros servicios o proveedores, conserva los mismos invariantes de seguridad y adapta librerías/pruebas al stack. No trates la ausencia de Node/Firebase como ausencia de controles aplicables.
