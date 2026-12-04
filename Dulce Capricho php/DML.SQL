USE dulce_capricho;

INSERT INTO usuarios
(nombre, apellido, correo, telefono, ciudad, direccion, password_hash, rol)
VALUES
('Administrador', 'Principal', 'admin@dulcecapricho.test', '3000000001',
 'Bogota', 'Sede administrativa', 'REEMPLAZAR_POR_HASH_PHP', 'admin'),
('Cliente', 'Prueba', 'cliente@dulcecapricho.test', '3000000002',
 'Bogota', 'Direccion del cliente', 'REEMPLAZAR_POR_HASH_PHP', 'cliente'),
('Pastelero', 'Prueba', 'pastelero@dulcecapricho.test', '3000000003',
 'Bogota', 'Sede Dulce Capricho', 'REEMPLAZAR_POR_HASH_PHP', 'pastelero'),
('Repartidor', 'Prueba', 'repartidor@dulcecapricho.test', '3000000004',
 'Bogota', 'Sede Dulce Capricho', 'REEMPLAZAR_POR_HASH_PHP', 'repartidor');


INSERT INTO categorias (nombre_categoria, descripcion)
VALUES
('Tortas', 'Tortas tradicionales y personalizadas'),
('Postres', 'Postres individuales y familiares'),
('Cupcakes', 'Cupcakes decorados');


INSERT INTO productos
(id_categoria, nombre_producto, descripcion, precio, stock, estado)
VALUES
(1, 'Torta de chocolate', 'Torta personalizable de chocolate', 85000.00, 10, 'disponible'),
(2, 'Cheesecake', 'Postre de queso', 65000.00, 8, 'disponible'),
(3, 'Cupcake de vainilla', 'Cupcake con decoración', 7000.00, 30, 'disponible');


INSERT INTO carrito (id_usuario, estado)
SELECT id_usuario, 'activo'
FROM usuarios
WHERE correo = 'cliente@dulcecapricho.test';


INSERT INTO detalle_carrito
(id_carrito, id_producto, cantidad, precio_unitario, subtotal,
 sabor, tamano, relleno, topping, decoracion, mensaje_personalizado)
SELECT c.id_carrito, p.id_producto, 1, p.precio, p.precio,
       'Chocolate', 'Grande', 'Arequipe', 'Fresas',
       'Decoracion especial', 'Feliz cumpleanos'
FROM carrito c
JOIN usuarios u ON u.id_usuario = c.id_usuario
JOIN productos p ON p.nombre_producto = 'Torta de chocolate'
WHERE u.correo = 'cliente@dulcecapricho.test'
ORDER BY c.id_carrito DESC
LIMIT 1;

-- muestra usuarios y roles.
SELECT id_usuario, nombre, apellido, correo, rol, estado
FROM usuarios;

-- muestra productos junto con su categoría.
SELECT p.id_producto, p.nombre_producto, p.precio, p.stock,
       c.nombre_categoria
FROM productos p
INNER JOIN categorias c ON c.id_categoria = p.id_categoria;


SELECT dc.id_detalle_carrito, u.correo, p.nombre_producto,
       dc.cantidad, dc.precio_unitario, dc.subtotal,
       dc.sabor, dc.tamano, dc.relleno, dc.topping
FROM detalle_carrito dc
INNER JOIN carrito c ON c.id_carrito = dc.id_carrito
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
INNER JOIN productos p ON p.id_producto = dc.id_producto;


SELECT COUNT(*) AS total_productos FROM productos;


SELECT nombre_producto, precio
FROM productos
ORDER BY precio DESC;


UPDATE productos
SET precio = 9.000
WHERE nombre_producto = 'Torta de chocolate';


UPDATE productos
SET estado = 'agotado'
WHERE nombre_producto = 'Cheesecake';


INSERT INTO pedidos;


INSERT INTO pedidos (
    id_carrito,
    id_usuario,
    id_pastelero,
    id_repartidor,
    direccion_entrega,
    costo_envio,
    total,
    estado
)
VALUES (
    1, 2, NULL, NULL,
    'Calle 123, Bogota',
    5000.00, 45000.00,
    'pendiente'
);

SELECT id_usuario, nombre, apellido, correo, rol
FROM usuarios
WHERE rol = 'cliente';

-- Cambiar el correo del administrador de .test a .com
UPDATE usuarios
SET correo = 'admin@dulcecapricho.com'
WHERE correo = 'admin@dulcecapricho.test';