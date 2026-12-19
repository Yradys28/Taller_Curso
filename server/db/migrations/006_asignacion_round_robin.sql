-- Migración 006: asignación Round-Robin de técnicos
-- 1) Columna opcional tecnico_id en ordenes_servicio (idempotente: verifica INFORMATION_SCHEMA)

SET @col_existe := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ordenes_servicio'
    AND COLUMN_NAME = 'tecnico_id'
);

SET @ddl := IF(
  @col_existe = 0,
  'ALTER TABLE ordenes_servicio ADD COLUMN tecnico_id INT UNSIGNED NULL AFTER cliente_id',
  'SELECT 1'
);

PREPARE stmt_tecnico_col FROM @ddl;
EXECUTE stmt_tecnico_col;
DEALLOCATE PREPARE stmt_tecnico_col;

-- 2) Índice idx_ordenes_tecnico (idempotente)

SET @idx_existe := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ordenes_servicio'
    AND INDEX_NAME = 'idx_ordenes_tecnico'
);

SET @ddl := IF(
  @idx_existe = 0,
  'ALTER TABLE ordenes_servicio ADD KEY idx_ordenes_tecnico (tecnico_id)',
  'SELECT 1'
);

PREPARE stmt_tecnico_idx FROM @ddl;
EXECUTE stmt_tecnico_idx;
DEALLOCATE PREPARE stmt_tecnico_idx;

-- 3) FK fk_ordenes_tecnico -> usuarios(id) (idempotente)

SET @fk_existe := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ordenes_servicio'
    AND CONSTRAINT_NAME = 'fk_ordenes_tecnico'
);

SET @ddl := IF(
  @fk_existe = 0,
  'ALTER TABLE ordenes_servicio ADD CONSTRAINT fk_ordenes_tecnico FOREIGN KEY (tecnico_id) REFERENCES usuarios (id) ON DELETE SET NULL ON UPDATE CASCADE',
  'SELECT 1'
);

PREPARE stmt_tecnico_fk FROM @ddl;
EXECUTE stmt_tecnico_fk;
DEALLOCATE PREPARE stmt_tecnico_fk;

-- 4) Tabla de control con una única fila de cursor (idempotente)

CREATE TABLE IF NOT EXISTS asignacion_cursor (
  id INT UNSIGNED NOT NULL,
  ultimo_tecnico_id INT UNSIGNED NULL,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5) Sembrado idempotente de la fila de control

INSERT IGNORE INTO asignacion_cursor (id, ultimo_tecnico_id) VALUES (1, NULL);
