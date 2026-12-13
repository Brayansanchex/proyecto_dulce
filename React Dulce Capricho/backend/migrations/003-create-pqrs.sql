CREATE TABLE IF NOT EXISTS pqrs (
  id_pqrs INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  id_pedido INT DEFAULT NULL,
  tipo ENUM('peticion', 'queja', 'reclamo', 'sugerencia') NOT NULL,
  asunto VARCHAR(120) NOT NULL,
  descripcion TEXT NOT NULL,
  estado ENUM('pendiente', 'en_revision', 'respondida', 'cerrada', 'eliminada')
    NOT NULL DEFAULT 'pendiente',
  respuesta TEXT DEFAULT NULL,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pqrs),
  KEY idx_pqrs_usuario_fecha (id_usuario, fecha_creacion),
  KEY idx_pqrs_estado_fecha (estado, fecha_actualizacion),
  KEY idx_pqrs_pedido (id_pedido),
  CONSTRAINT fk_pqrs_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario) ON UPDATE CASCADE,
  CONSTRAINT fk_pqrs_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
