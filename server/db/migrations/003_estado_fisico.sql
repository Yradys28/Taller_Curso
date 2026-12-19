-- Migración 003: campo opcional estado_fisico en ordenes_servicio
-- Verifica INFORMATION_SCHEMA.COLUMNS antes de ejecutar ALTER TABLE (idempotente)

SET @col_existe := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ordenes_servicio'
    AND COLUMN_NAME = 'estado_fisico'
);

SET @ddl := IF(
  @col_existe = 0,
  'ALTER TABLE ordenes_servicio ADD COLUMN estado_fisico TEXT NULL AFTER accesorios',
  'SELECT 1'
);

PREPARE stmt_estado_fisico FROM @ddl;
EXECUTE stmt_estado_fisico;
DEALLOCATE PREPARE stmt_estado_fisico;
