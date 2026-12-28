# Perfil: PostgreSQL / ORM / RLS
Criterio de auditoría. La auditoría no modifica el repositorio: cada control se reporta como `APLICA`, `NO_APLICA_CON_EVIDENCIA` o `POR_DETERMINAR`, y lo que falle se registra como hallazgo `SEC-NNN`.

Identifica versión real, rol runtime, rol migrador, pool, ORM y consultas raw. Si el aislamiento se resuelve por bases/esquemas separados, documenta esa decisión; RLS es especialmente relevante en tablas compartidas.

- El runtime no debe ser superusuario, tener `BYPASSRLS` ni ser propietario de tablas protegidas. `FORCE ROW LEVEL SECURITY` no limita a superusuarios/BYPASSRLS ni reemplaza separar al propietario capaz de alterar políticas. [RLS][S20].
- Diseña políticas para lectura y escritura, usando `USING` y `WITH CHECK` donde correspondan; revisa interacción de políticas, grants, funciones y vistas privilegiadas. [CREATE POLICY][S56].
- Establece el contexto de organización después de verificar membresía. Una variable de sesión no autentica al usuario. Si se usa contexto por transacción, aplícalo con ámbito local y mantén `BEGIN`, contexto, consultas y cierre en la misma conexión; libera/limpia correctamente el cliente. [SET][S51], [node-postgres Transactions][S52].
- Parametriza valores; permite sólo identificadores de consulta fijados por código. Usa restricciones e índices que impidan referencias cruzadas cuando el dominio lo exija. [Queries][S53].
- Prueba con el rol runtime y con pool reutilizado: contexto ausente, A/B simultáneos, rollback y cambios de organización. No pruebes únicamente el caso de `SELECT`.

Una RLS que utiliza contexto establecido por el propio servicio es una capa adicional; no vuelve segura una vía de SQL arbitrario ni una credencial del runtime entregada al cliente.
