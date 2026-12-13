-- BASE DE DATOS DULCE CAPRICHO


DROP DATABASE IF EXISTS dulce_capricho;

CREATE DATABASE dulce_capricho
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE dulce_capricho;

CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NULL,
    tipo_documento VARCHAR(30),
    numero_documento VARCHAR(30) UNIQUE,
    telefono VARCHAR(20),
    correo VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    ciudad VARCHAR(100),
    direccion VARCHAR(255),
    rol ENUM('admin', 'cliente', 'pastelero', 'repartidor') NOT NULL DEFAULT 'cliente',
    estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- clasifica los productos del catálogo.
CREATE TABLE categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre_categoria VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255),
    estado ENUM('activa', 'inactiva') NOT NULL DEFAULT 'activa'
) ENGINE=InnoDB;

-- almacenamiento de los productos de Dulce Capricho.
CREATE TABLE productos (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    id_categoria INT NOT NULL,
    nombre_producto VARCHAR(120) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    imagen VARCHAR(255),
    estado ENUM('disponible', 'agotado', 'inactivo') NOT NULL DEFAULT 'disponible',
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_productos_categoria
        FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- almacena el carrito de compras de cada cliente.
CREATE TABLE carrito (
    id_carrito INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('activo', 'procesado', 'abandonado') NOT NULL DEFAULT 'activo',
    CONSTRAINT fk_carrito_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- productos, cantidades y opciones personalizadas.
CREATE TABLE detalle_carrito (
    id_detalle_carrito INT AUTO_INCREMENT PRIMARY KEY,
    id_carrito INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    sabor VARCHAR(80),
    tamano VARCHAR(50),
    relleno VARCHAR(100),
    topping VARCHAR(150),
    decoracion VARCHAR(150),
    mensaje_personalizado VARCHAR(150),
    CONSTRAINT fk_detalle_carrito_carrito
        FOREIGN KEY (id_carrito) REFERENCES carrito(id_carrito)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detalle_carrito_producto
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;


CREATE TABLE pedidos (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_carrito INT NOT NULL UNIQUE,
    id_usuario INT NOT NULL,
    id_pastelero INT NULL,
    id_repartidor INT NULL,
    fecha_pedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    direccion_entrega VARCHAR(255) NOT NULL,
    costo_envio DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'en_preparacion', 'listo', 'enviado', 'entregado', 'cancelado')
        NOT NULL DEFAULT 'pendiente',
    CONSTRAINT fk_pedidos_carrito
        FOREIGN KEY (id_carrito) REFERENCES carrito(id_carrito)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pedidos_cliente
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pedidos_pastelero
        FOREIGN KEY (id_pastelero) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pedidos_repartidor
        FOREIGN KEY (id_repartidor) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- registra la transacción.xxxxx
CREATE TABLE pagos (
    id_pago INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    metodo_pago ENUM('efectivo', 'transferencia', 'tarjeta', 'pasarela') NOT NULL,
    referencia_pago VARCHAR(120),
    monto DECIMAL(10,2) NOT NULL,
    estado ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'cancelado')
        NOT NULL DEFAULT 'pendiente',
    fecha_pago DATETIME NULL,
    CONSTRAINT fk_pagos_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- FACTURAS: registra la factura correspondiente a un pedido.
CREATE TABLE facturas (
    id_factura INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL UNIQUE,
    numero_factura VARCHAR(50) NOT NULL UNIQUE,
    fecha_emision DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_factura DECIMAL(10,2) NOT NULL,
    estado ENUM('emitida', 'anulada') NOT NULL DEFAULT 'emitida',
    CONSTRAINT fk_facturas_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- PQRS: peticiones, quejas, reclamos y sugerencias.
CREATE TABLE pqrs (
    id_pqrs INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    id_pedido INT NULL,
    tipo ENUM('peticion', 'queja', 'reclamo', 'sugerencia') NOT NULL,
    asunto VARCHAR(120) NOT NULL,
    descripcion TEXT NOT NULL,
    estado ENUM('pendiente', 'en_revision', 'respondida', 'cerrada', 'eliminada')
        NOT NULL DEFAULT 'pendiente',
    respuesta TEXT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_pqrs_usuario_fecha (id_usuario, fecha_creacion),
    INDEX idx_pqrs_estado_fecha (estado, fecha_actualizacion),
    INDEX idx_pqrs_pedido (id_pedido),
    CONSTRAINT fk_pqrs_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pqrs_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- SENTENCIAS DE ELIMINACION EN DDL (DROP y TRUNCATE)
-- Se practican sobre objetos de prueba para no afectar el sistema.
-- ============================================================

CREATE TABLE promociones_prueba (
    id_promocion INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    observacion VARCHAR(255),
    INDEX idx_promo_nombre (nombre),
    CONSTRAINT fk_promo_producto
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
) ENGINE=InnoDB;

CREATE VIEW vista_promociones_prueba AS
SELECT id_promocion, nombre FROM promociones_prueba;

-- 1. Eliminar una vista.
DROP VIEW IF EXISTS vista_promociones_prueba;

-- 2. Eliminar una columna.
ALTER TABLE promociones_prueba DROP COLUMN observacion;

-- 3. Eliminar un indice.
ALTER TABLE promociones_prueba DROP INDEX idx_promo_nombre;

-- 4. Eliminar una llave foranea.
ALTER TABLE promociones_prueba DROP FOREIGN KEY fk_promo_producto;

-- 5. Vaciar la tabla (borra todas las filas y conserva la estructura).
TRUNCATE TABLE promociones_prueba;

-- 6. Eliminar la tabla completa.
DROP TABLE IF EXISTS promociones_prueba;

-- Verifica las tablas creadas.
SHOW TABLES;

-- ============================================================
-- AÑADIR Y MODIFICAR ESTRUCTURA (DDL)
-- ============================================================

-- Añadir una columna.
ALTER TABLE productos ADD COLUMN destacado TINYINT(1) NOT NULL DEFAULT 0;

-- Modificar una columna.
ALTER TABLE productos MODIFY COLUMN nombre_producto VARCHAR(150) NOT NULL;

-- Añadir un indice para buscar mas rapido por nombre.
ALTER TABLE productos ADD INDEX idx_productos_nombre (nombre_producto);

-- ============================================================
-- AÑADIR, BUSCAR, MODIFICAR Y ELIMINAR DATOS (DML y DQL)
-- ============================================================

-- Añadir registros.
INSERT INTO categorias (nombre_categoria, descripcion)
VALUES ('Categoria de prueba', 'Registro para practicar');

SET @id_cat = LAST_INSERT_ID();

INSERT INTO productos (id_categoria, nombre_producto, precio, stock)
VALUES (@id_cat, 'Torta de prueba', 45000, 5),
       (@id_cat, 'Galleta de prueba', 3000, 20);

-- Buscar todos los productos.
SELECT * FROM productos;

-- Buscar por parte del nombre.
SELECT * FROM productos WHERE nombre_producto LIKE '%Torta%';

-- Buscar por rango de precio.
SELECT nombre_producto, precio FROM productos
WHERE precio BETWEEN 1000 AND 10000;

-- Buscar productos con su categoria, del mas costoso al mas economico.
SELECT p.nombre_producto, p.precio, c.nombre_categoria
FROM productos p
INNER JOIN categorias c ON c.id_categoria = p.id_categoria
ORDER BY p.precio DESC;

-- Contar productos por categoria.
SELECT c.nombre_categoria, COUNT(p.id_producto) AS total
FROM categorias c
LEFT JOIN productos p ON p.id_categoria = c.id_categoria
GROUP BY c.id_categoria, c.nombre_categoria;

-- Modificar un registro.
UPDATE productos SET precio = 48000, destacado = 1
WHERE nombre_producto = 'Torta de prueba';

-- Eliminar registros (primero los productos y luego la categoria).
DELETE FROM productos WHERE id_categoria = @id_cat;
DELETE FROM categorias WHERE id_categoria = @id_cat;

-- ============================================================
-- SEGURIDAD (DCL): usuarios, roles y permisos.
-- Ejecutar como root.
-- ============================================================

-- Se eliminan las cuentas anteriores para que no conserven permisos viejos.
DROP USER IF EXISTS 'dc_admin'@'localhost';
DROP USER IF EXISTS 'dc_cliente'@'localhost';
DROP USER IF EXISTS 'dc_pastelero'@'localhost';
DROP USER IF EXISTS 'dc_repartidor'@'localhost';

-- Cambiar estas claves antes de usar el sistema.
CREATE USER 'dc_admin'@'localhost' IDENTIFIED BY 'CAMBIAR_Admin_Clave_Segura_2026!';
CREATE USER 'dc_cliente'@'localhost' IDENTIFIED BY 'CAMBIAR_Cliente_Clave_Segura_2026!';
CREATE USER 'dc_pastelero'@'localhost' IDENTIFIED BY 'CAMBIAR_Pastelero_Clave_Segura_2026!';
CREATE USER 'dc_repartidor'@'localhost' IDENTIFIED BY 'CAMBIAR_Repartidor_Clave_Segura_2026!';

-- 1. ADMINISTRADOR: control total de la base de datos.
GRANT ALL PRIVILEGES ON dulce_capricho.* TO 'dc_admin'@'localhost';

-- 2. CLIENTE: catalogo.
GRANT SELECT ON dulce_capricho.categorias TO 'dc_cliente'@'localhost';
GRANT SELECT ON dulce_capricho.productos TO 'dc_cliente'@'localhost';

-- Carrito y detalle.
GRANT SELECT, INSERT, UPDATE, DELETE ON dulce_capricho.carrito TO 'dc_cliente'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON dulce_capricho.detalle_carrito TO 'dc_cliente'@'localhost';

-- Pedidos: no puede asignar empleados ni definir el estado.
GRANT SELECT,
      INSERT (id_carrito, id_usuario, direccion_entrega, costo_envio, total)
ON dulce_capricho.pedidos TO 'dc_cliente'@'localhost';

-- Pagos: no puede registrar un pago como aprobado.
GRANT SELECT,
      INSERT (id_pedido, metodo_pago, referencia_pago, monto)
ON dulce_capricho.pagos TO 'dc_cliente'@'localhost';

GRANT SELECT ON dulce_capricho.facturas TO 'dc_cliente'@'localhost';

-- PQRS: puede crearlas y consultarlas, pero no responderlas.
GRANT SELECT,
      INSERT (id_usuario, id_pedido, tipo, asunto, descripcion)
ON dulce_capricho.pqrs TO 'dc_cliente'@'localhost';

-- 3. PASTELERO: consulta lo necesario y cambia solo el estado del pedido.
GRANT SELECT ON dulce_capricho.productos TO 'dc_pastelero'@'localhost';
GRANT SELECT ON dulce_capricho.detalle_carrito TO 'dc_pastelero'@'localhost';
GRANT SELECT, UPDATE (estado) ON dulce_capricho.pedidos TO 'dc_pastelero'@'localhost';

-- 4. REPARTIDOR: consulta pedidos y cambia solo su estado.
GRANT SELECT, UPDATE (estado) ON dulce_capricho.pedidos TO 'dc_repartidor'@'localhost';

FLUSH PRIVILEGES;

-- Verificacion.
SELECT User, Host
FROM mysql.user
WHERE User IN ('dc_admin', 'dc_cliente', 'dc_pastelero', 'dc_repartidor');

SHOW GRANTS FOR 'dc_admin'@'localhost';
SHOW GRANTS FOR 'dc_cliente'@'localhost';
SHOW GRANTS FOR 'dc_pastelero'@'localhost';
SHOW GRANTS FOR 'dc_repartidor'@'localhost';
