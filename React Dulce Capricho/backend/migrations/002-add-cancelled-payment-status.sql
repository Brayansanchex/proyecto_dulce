ALTER TABLE pagos
  MODIFY COLUMN estado
    ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'cancelado')
    NOT NULL DEFAULT 'pendiente';
