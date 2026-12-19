-- Migración 004: fotos del equipo (1:N) asociadas a ordenes_servicio

CREATE TABLE IF NOT EXISTS fotos_orden (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  orden_id INT UNSIGNED NOT NULL,
  ruta VARCHAR(255) NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fotos_orden (orden_id),
  CONSTRAINT fk_fotos_orden FOREIGN KEY (orden_id) REFERENCES ordenes_servicio (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
