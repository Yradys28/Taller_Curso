-- Migración 001: esquema inicial TallerPro (3 tablas InnoDB)

CREATE TABLE IF NOT EXISTS clientes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  cedula VARCHAR(30) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clientes_cedula (cedula),
  KEY idx_clientes_telefono (telefono),
  KEY idx_clientes_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ordenes_servicio (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(20) NULL,
  cliente_id INT UNSIGNED NOT NULL,
  equipo_tipo VARCHAR(50) NOT NULL,
  marca_modelo VARCHAR(120) NOT NULL,
  imei_serial VARCHAR(60) NULL,
  clave_bloqueo VARCHAR(60) NULL,
  accesorios VARCHAR(255) NULL,
  falla_reportada TEXT NOT NULL,
  diagnostico_tecnico TEXT NULL,
  estado ENUM('recibido', 'diagnostico', 'aprobado', 'en_reparacion', 'listo', 'entregado', 'cancelado') NOT NULL DEFAULT 'recibido',
  total_usd DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  abono_usd DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  historial JSON NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ordenes_codigo (codigo),
  KEY idx_ordenes_cliente (cliente_id),
  KEY idx_ordenes_imei (imei_serial),
  KEY idx_ordenes_estado (estado),
  KEY idx_ordenes_creado (creado_en),
  CONSTRAINT fk_ordenes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_ordenes_total_no_neg CHECK (total_usd >= 0),
  CONSTRAINT chk_ordenes_abono_no_neg CHECK (abono_usd >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS items_orden (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  orden_id INT UNSIGNED NOT NULL,
  tipo ENUM('repuesto', 'mano_obra') NOT NULL,
  descripcion VARCHAR(180) NOT NULL,
  cantidad DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  precio_unitario_usd DECIMAL(12,2) NOT NULL,
  subtotal_usd DECIMAL(12,2) AS (ROUND(cantidad * precio_unitario_usd, 2)) STORED,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_items_orden (orden_id),
  CONSTRAINT fk_items_orden FOREIGN KEY (orden_id) REFERENCES ordenes_servicio (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_items_cantidad_pos CHECK (cantidad > 0),
  CONSTRAINT chk_items_precio_no_neg CHECK (precio_unitario_usd >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
