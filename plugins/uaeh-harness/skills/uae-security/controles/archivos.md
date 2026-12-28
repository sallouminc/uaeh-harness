# Archivos
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

## CTRL-10 — Archivos, cargas y descargas

**Prioridad:** P0 para exposición/ejecución; P1 para endurecimiento. **Aplica:** documentos, imágenes, audio, importaciones y exportaciones.

Autoriza subir y descargar; usa almacenamiento privado y nombres generados. Elige formatos permitidos, límite por archivo, cantidad y tamaño total; limita expansión de comprimidos, páginas, píxeles y tiempo de procesamiento según corresponda. Comprueba contenido real: extensión y `Content-Type` enviados por el cliente no bastan.

Procesa formatos complejos en un entorno restringido. Usa cuarentena/análisis cuando el riesgo lo exija y no publiques antes de terminarlo. No envíes documentos clínicos o privados a analizadores públicos sin autorización para ese tratamiento. Bloquea traversal, sobrescrituras y ejecución de archivos subidos. [File Upload][S22].

Trata enlaces firmados o tokens de descarga como credenciales transferibles: usa alcance y expiración acordes al dato. Si se exige revocación inmediata, sirve mediante autorización vigente o un mecanismo equivalente comprobado.

**Aceptación:** MIME falso, extensión engañosa, expansión excesiva y rutas manipuladas fallan. No se obtienen archivos fuera de autorización mediante ID, miniatura, previsualización o enlaces vencidos/revocados. Si se usan enlaces transferibles vigentes, documenta su alcance y ventana de exposición. Si se exige comprobar identidad en cada descarga, implementa y prueba acceso autenticado.
