-- Migración 002: catálogo dinámico de tipos de equipo

CREATE TABLE IF NOT EXISTS tipos_equipo (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tipos_equipo_nombre (nombre),
  KEY idx_tipos_equipo_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO tipos_equipo (nombre, activo) VALUES
  ('Celular', 1),
  ('Laptop', 1),
  ('Tablet', 1),
  ('Consola', 1),
  ('PC', 1);
