
USE dulce_capricho;

-- 1. CREAR USUARIO ADMINISTRADOR

-- Ejecutar con una cuenta que tenga permisos
-- para crear usuarios.

CREATE USER IF NOT EXISTS
'administrador_dc'@'localhost'
IDENTIFIED BY 'Dc_Admin_2026!Segura';

-- 2. CREAR USUARIO DE CONSULTA
CREATE USER IF NOT EXISTS
'consulta_dc'@'localhost'
IDENTIFIED BY 'Dc_Consulta_2026!Segura';


-- 3. CREAR USUARIO PARA OPERACIONES
CREATE USER IF NOT EXISTS
'operador_dc'@'localhost'
IDENTIFIED BY 'Dc_Operador_2026!Segura';


-- 4. PERMISOS DEL ADMINISTRADOR
GRANT ALL PRIVILEGES
ON dulce_capricho.*
TO 'administrador_dc'@'localhost';


-- 5. PERMISOS DEL USUARIO DE CONSULTA
GRANT SELECT
ON dulce_capricho.*
TO 'consulta_dc'@'localhost';


-- 6. PERMISOS DEL USUARIO OPERADOR
GRANT SELECT, INSERT, UPDATE
ON dulce_capricho.*
TO 'operador_dc'@'localhost';


-- 7. APLICAR CAMBIOS DE PRIVILEGIOS
FLUSH PRIVILEGES;


-- 8. CONSULTAR USUARIOS CREADOS
SELECT User, Host
FROM mysql.user
WHERE User IN (
    'administrador_dc',
    'consulta_dc',
    'operador_dc'
);


-- 9. CONSULTAR PERMISOS DEL ADMINISTRADOR
SHOW GRANTS FOR 'administrador_dc'@'localhost';


-- 10. CONSULTAR PERMISOS DEL USUARIO DE CONSULTA
SHOW GRANTS FOR 'consulta_dc'@'localhost';


-- 11. CONSULTAR PERMISOS DEL OPERADOR
SHOW GRANTS FOR 'operador_dc'@'localhost';


-- 12. REVOCAR PERMISO DE ACTUALIZACION
-- Ejemplo: quitar UPDATE al operador.


-- REVOKE UPDATE
-- ON dulce_capricho.*
-- FROM 'operador_dc'@'localhost';


-- 13. ELIMINAR UN USUARIO
-- Ejecutar únicamente si se necesita eliminarlo.


-- DROP USER 'consulta_dc'@'localhost';