USE dulce_capricho;

INSERT INTO categorias (nombre_categoria, descripcion, estado)
SELECT 'Tortas', 'Tortas tradicionales y personalizadas', 'activa'
WHERE NOT EXISTS (
    SELECT 1 FROM categorias WHERE nombre_categoria = 'Tortas'
);

INSERT INTO categorias (nombre_categoria, descripcion, estado)
SELECT 'Postres', 'Postres individuales y familiares', 'activa'
WHERE NOT EXISTS (
    SELECT 1 FROM categorias WHERE nombre_categoria = 'Postres'
);

INSERT INTO categorias (nombre_categoria, descripcion, estado)
SELECT 'Cupcakes', 'Cupcakes decorados', 'activa'
WHERE NOT EXISTS (
    SELECT 1 FROM categorias WHERE nombre_categoria = 'Cupcakes'
);



INSERT INTO productos
(id_categoria, nombre_producto, descripcion, precio, stock, estado)
SELECT c.id_categoria, 'Torta de chocolate',
       'Torta personalizable de chocolate', 9.00, 10, 'disponible'
FROM categorias c
WHERE c.nombre_categoria = 'Tortas'
AND NOT EXISTS (
    SELECT 1 FROM productos
    WHERE nombre_producto = 'Torta de chocolate'
);

INSERT INTO productos
(id_categoria, nombre_producto, descripcion, precio, stock, estado)
SELECT c.id_categoria, 'Cheesecake',
       'Postre de queso', 7.50, 8, 'agotado'
FROM categorias c
WHERE c.nombre_categoria = 'Postres'
AND NOT EXISTS (
    SELECT 1 FROM productos WHERE nombre_producto = 'Cheesecake'
);

INSERT INTO productos
(id_categoria, nombre_producto, descripcion, precio, stock, estado)
SELECT c.id_categoria, 'Cupcake de vainilla',
       'Cupcake con decoracion', 8.00, 30, 'disponible'
FROM categorias c
WHERE c.nombre_categoria = 'Cupcakes'
AND NOT EXISTS (
    SELECT 1 FROM productos
    WHERE nombre_producto = 'Cupcake de vainilla'
);

INSERT INTO carrito (id_usuario, estado)
SELECT u.id_usuario, 'activo'
FROM usuarios u
WHERE u.correo = 'cliente@dulcecapricho.com'
AND NOT EXISTS (
    SELECT 1
    FROM carrito c
    WHERE c.id_usuario = u.id_usuario
      AND c.estado = 'activo'
);

INSERT INTO detalle_carrito
(id_carrito, id_producto, cantidad, precio_unitario, subtotal,
 sabor, tamano, relleno, topping, decoracion, mensaje_personalizado)
SELECT
    c.id_carrito,
    p.id_producto,
    1,
    p.precio,
    p.precio,
    'Chocolate',
    'Grande',
    'Arequipe',
    'Fresas',
    'Decoracion especial',
    'Feliz cumpleanos'
FROM carrito c
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
INNER JOIN productos p ON p.nombre_producto = 'Torta de chocolate'
WHERE u.correo = 'cliente@dulcecapricho.com'
  AND c.estado = 'activo'
  AND NOT EXISTS (
      SELECT 1
      FROM detalle_carrito dc
      WHERE dc.id_carrito = c.id_carrito
        AND dc.id_producto = p.id_producto
  );

INSERT INTO pedidos
(id_carrito, id_usuario, id_pastelero, id_repartidor,
 direccion_entrega, costo_envio, total, estado)
SELECT
    c.id_carrito,
    c.id_usuario,
    NULL,
    NULL,
    COALESCE(u.direccion, 'Direccion pendiente'),
    5000.00,
    COALESCE(SUM(dc.subtotal), 0) + 5000.00,
    'pendiente'
FROM carrito c
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
INNER JOIN detalle_carrito dc ON dc.id_carrito = c.id_carrito
WHERE u.correo = 'cliente@dulcecapricho.com'
  AND c.estado = 'activo'
  AND NOT EXISTS (
      SELECT 1 FROM pedidos p WHERE p.id_carrito = c.id_carrito
  )
GROUP BY c.id_carrito, c.id_usuario, u.direccion;

INSERT INTO pagos
(id_pedido, metodo_pago, referencia_pago, monto, estado, fecha_pago)
SELECT
    p.id_pedido,
    'transferencia',
    'REF-DC-001',
    p.total,
    'pendiente',
    NULL
FROM pedidos p
WHERE p.id_pedido = 1
  AND NOT EXISTS (
      SELECT 1
      FROM pagos pg
      WHERE pg.referencia_pago = 'REF-DC-001'
  );


INSERT INTO facturas
(id_pedido, numero_factura, total_factura, estado)
SELECT
    p.id_pedido,
    CONCAT('FACT-DC-', p.id_pedido),
    p.total,
    'emitida'
FROM pedidos p
INNER JOIN pagos pg ON pg.id_pedido = p.id_pedido
WHERE pg.estado = 'aprobado'
  AND NOT EXISTS (
      SELECT 1
      FROM facturas f
      WHERE f.id_pedido = p.id_pedido
         OR f.numero_factura = CONCAT('FACT-DC-', p.id_pedido)
  );



INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Postres con fresa', 'Fresas con chocolate y fresas mágicas', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Postres con fresa');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Waffle', 'Waffles con toppings', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Waffle');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Creppe', 'Crepes dulces', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Creppe');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Bebidas frias', 'Sodas, limonadas y bebidas frutales', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Bebidas frias');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Café frio', 'Frappés', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Café frio');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Jugos en leche', 'Jugos de fruta en leche', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Jugos en leche');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Malteadas', 'Malteadas de helado', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Malteadas');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Jugo natural', 'Jugos de fruta en agua', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Jugo natural');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Helados', 'Helados por tamaño', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Helados');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Postres Helados', 'Granizados, cholados y raspados', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Postres Helados');
INSERT INTO `categorias` (`nombre_categoria`, `descripcion`, `estado`)
SELECT 'Toppings', 'Adiciones para personalizar los productos', 'activa' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `categorias` WHERE `nombre_categoria` = 'Toppings');

-- Consultar usuarios y roles.
SELECT id_usuario, nombre, apellido, correo, telefono, rol, estado
FROM usuarios
ORDER BY id_usuario;

--Consultar categorias.
SELECT id_categoria, nombre_categoria, descripcion, estado
FROM categorias
ORDER BY id_categoria;

-- Consultar productos con su categoria.
SELECT p.id_producto, p.nombre_producto, p.descripcion,
       p.precio, p.stock, p.estado, c.nombre_categoria
FROM productos p
INNER JOIN categorias c ON c.id_categoria = p.id_categoria
ORDER BY p.id_producto;

-- Consultar carritos con el nombre del usuario.
SELECT c.id_carrito, u.nombre, u.apellido, u.correo,
       c.fecha_creacion, c.estado
FROM carrito c
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
ORDER BY c.id_carrito;

-- Consultar detalle del carrito.
SELECT dc.id_detalle_carrito, dc.id_carrito,
       p.nombre_producto, dc.cantidad, dc.precio_unitario,
       dc.subtotal, dc.sabor, dc.tamano, dc.relleno,
       dc.topping, dc.decoracion, dc.mensaje_personalizado
FROM detalle_carrito dc
INNER JOIN productos p ON p.id_producto = dc.id_producto
ORDER BY dc.id_detalle_carrito;

-- Consultar pedidos con datos del cliente.
SELECT p.id_pedido, p.id_carrito, u.nombre, u.apellido,
       p.fecha_pedido, p.direccion_entrega, p.costo_envio,
       p.total, p.estado
FROM pedidos p
INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
ORDER BY p.id_pedido;

-- Consultar pagos con el pedido relacionado.
SELECT pg.id_pago, pg.id_pedido, pg.metodo_pago,
       pg.referencia_pago, pg.monto, pg.estado, pg.fecha_pago
FROM pagos pg
ORDER BY pg.id_pago;

-- Consultar facturas con el pedido relacionado.
SELECT f.id_factura, f.id_pedido, f.numero_factura,
       f.fecha_emision, f.total_factura, f.estado
FROM facturas f
ORDER BY f.id_factura;

-- Contar productos registrados.
SELECT COUNT(*) AS total_productos
FROM productos;

-- Mostrar productos del mas costoso al mas economico.
SELECT nombre_producto, precio
FROM productos
ORDER BY precio DESC;

-- Mostrar pedidos pendientes.
SELECT id_pedido, id_usuario, fecha_pedido, total, estado
FROM pedidos
WHERE estado = 'pendiente';

-- Mostrar clientes registrados.
SELECT id_usuario, nombre, apellido, correo, telefono
FROM usuarios
WHERE rol = 'cliente';

-- Resumen del valor de cada carrito.
SELECT c.id_carrito, u.correo,
       COALESCE(SUM(dc.subtotal), 0) AS total_carrito
FROM carrito c
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
LEFT JOIN detalle_carrito dc ON dc.id_carrito = c.id_carrito
GROUP BY c.id_carrito, u.correo;


-- 3. CONSULTAS UPDATE 
--Actualizar el precio de un producto.
UPDATE productos
SET precio = 10.00
WHERE nombre_producto = 'Torta de chocolate';

--Cambiar el estado de un producto.
UPDATE productos
SET estado = 'agotado'
WHERE nombre_producto = 'Cheesecake';

-- Actualizar el estado de un pedido.
UPDATE pedidos
SET estado = 'en_preparacion'
WHERE id_pedido = 1;

-- 3.4. Asignar un pastelero al pedido.
UPDATE pedidos
SET id_pastelero = (
SELECT id_usuario
FROM usuarios
WHERE correo = 'pastelero@dulcecapricho.com'
AND rol = 'pastelero'
)
WHERE id_pedido = 1;

-- 3.5. Asignar un repartidor al pedido.
UPDATE pedidos
SET id_repartidor = (
SELECT id_usuario
FROM usuarios
WHERE correo = 'repartidor@dulcecapricho.com'
AND rol = 'repartidor'
)
WHERE id_pedido = 1;

-- 3.6. Aprobar un pago despues de confirmar el ingreso del dinero.
UPDATE pagos
SET estado = 'aprobado', fecha_pago = CURRENT_TIMESTAMP()
WHERE referencia_pago = 'REF-DC-001';

-- 4.1. Eliminar un detalle especifico del carrito.
DELETE FROM detalle_carrito
WHERE id_detalle_carrito = 1;

-- 4.2. Eliminar un carrito solamente si no tiene pedido asociado.
DELETE FROM carrito
WHERE id_carrito = 1
AND NOT EXISTS (
SELECT 1 FROM pedidos
WHERE pedidos.id_carrito = carrito.id_carrito
);

-- 4.3. Eliminar un producto solamente si no esta utilizad en detalles de carrito.
DELETE FROM productos
WHERE id_producto = 3
AND NOT EXISTS (
SELECT 1 FROM detalle_carrito
WHERE detalle_carrito.id_producto = productos.id_producto
);
