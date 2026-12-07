<?php

$conexion = new mysqli(
    "localhost",
    "root",
    "",
    "dulce_capricho"
);

$sql = "SELECT password_hash 
        FROM usuarios 
        WHERE id_usuario = 1";

$resultado = $conexion->query($sql);

$usuario = $resultado->fetch_assoc();

$clave = "Admin123!";

if (password_verify($clave, $usuario['password_hash'])) {
    echo "La contraseña del administrador está correctamente protegida.";
} else {
    echo "La contraseña no coincide.";
}

?>