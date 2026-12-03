/*

Roles:
  1. admin
  2. cliente
  3. pastelero
  4. repartidor
*/

USE dulce_capricho;

CREATE USER IF NOT EXISTS 'dc_admin'@'localhost'
IDENTIFIED BY 'CAMBIAR_Admin_Clave_Segura_2026!';

CREATE USER IF NOT EXISTS 'dc_cliente'@'localhost'
IDENTIFIED BY 'CAMBIAR_Cliente_Clave_Segura_2026!';

CREATE USER IF NOT EXISTS 'dc_pastelero'@'localhost'
IDENTIFIED BY 'CAMBIAR_Pastelero_Clave_Segura_2026!';


CREATE USER IF NOT EXISTS 'dc_repartidor'@'localhost'
IDENTIFIED BY 'CAMBIAR_Repartidor_Clave_Segura_2026!';



-- ALL PRIVILEGES permite administrar las tablas y datos.
GRANT ALL PRIVILEGES
ON dulce_capricho.*
TO 'dc_admin'@'localhost';



-- Puede consultar el catálogo de categorías y productos.
GRANT SELECT
ON dulce_capricho.categorias
TO 'dc_cliente'@'localhost';

GRANT SELECT
ON dulce_capricho.productos
TO 'dc_cliente'@'localhost';

-- Puede consultar y gestionar su carrito y sus detalles.
GRANT SELECT, INSERT, UPDATE, DELETE
ON dulce_capricho.carrito
TO 'dc_cliente'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON dulce_capricho.detalle_carrito
TO 'dc_cliente'@'localhost';

-- Puede registrar pedidos y consultar su información.
GRANT SELECT, INSERT
ON dulce_capricho.pedidos
TO 'dc_cliente'@'localhost';

-- Puede registrar y consultar los pagos asociados al proceso de compra.
-- La confirmación real del pago debe validarse con la pasarela de pago.
GRANT SELECT, INSERT
ON dulce_capricho.pagos
TO 'dc_cliente'@'localhost';

-- Puede consultar las facturas generadas.
GRANT SELECT
ON dulce_capricho.facturas
TO 'dc_cliente'@'localhost';


-- Puede consultar los productos para preparar los pedidos.
GRANT SELECT
ON dulce_capricho.productos
TO 'dc_pastelero'@'localhost';

-- Puede consultar los pedidos y sus detalles de personalización.
GRANT SELECT
ON dulce_capricho.pedidos
TO 'dc_pastelero'@'localhost';

GRANT SELECT
ON dulce_capricho.detalle_carrito
TO 'dc_pastelero'@'localhost';

-- Puede actualizar el estado de preparación de los pedidos.
-- La aplicación debe validar que el pedido esté asignado al pastelero.
GRANT UPDATE
ON dulce_capricho.pedidos
TO 'dc_pastelero'@'localhost';


-- Puede consultar los pedidos para conocer las entregas asignadas.
GRANT SELECT
ON dulce_capricho.pedidos
TO 'dc_repartidor'@'localhost';

-- Puede actualizar el estado de entrega del pedido.
-- La aplicación debe validar que el pedido esté asignado al repartidor.
GRANT UPDATE
ON dulce_capricho.pedidos
TO 'dc_repartidor'@'localhost';

--APLICAR LOS CAMBIOS DE PRIVILEGIOS

FLUSH PRIVILEGES;


-- Muestra las cuentas de seguridad de Dulce Capricho.
SELECT User, Host
FROM mysql.user
WHERE User IN (
    'dc_admin',
    'dc_cliente',
    'dc_pastelero',
    'dc_repartidor'
);

-- Permisos del administrador.
SHOW GRANTS FOR 'dc_admin'@'localhost';

-- Permisos del cliente.
SHOW GRANTS FOR 'dc_cliente'@'localhost';

-- Permisos del pastelero.
SHOW GRANTS FOR 'dc_pastelero'@'localhost';

-- Permisos del repartidor.
SHOW GRANTS FOR 'dc_repartidor'@'localhost';

