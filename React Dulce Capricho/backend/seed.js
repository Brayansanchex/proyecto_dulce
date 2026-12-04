// Crea o actualiza el usuario administrador. Se ejecuta con: npm run seed
const bcrypt = require('bcryptjs');
require('dotenv').config();
const pool = require('./src/config/db');

async function crearUsuarioAdmin() {
  const nombre = process.env.SEED_ADMIN_NOMBRES || 'Administrador';
  const apellido = process.env.SEED_ADMIN_APELLIDOS || 'Principal';
  const correo = process.env.SEED_ADMIN_EMAIL || 'admin@dulcecapricho.com';
  const passwordPlano = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';

  try {
    const hash = await bcrypt.hash(passwordPlano, 10);

    const [existentes] = await pool.query(
      'SELECT id_usuario FROM usuarios WHERE correo = ?',
      [correo]
    );

    if (existentes.length > 0) {
      // Ya existe (viene en el SQL con un hash de relleno): le ponemos la contraseña real
      await pool.query(
        "UPDATE usuarios SET password_hash = ?, rol = 'admin', estado = 'activo' WHERE correo = ?",
        [hash, correo]
      );
      console.log(`Se actualizó la contraseña de ${correo}`);
    } else {
      await pool.query(
        `INSERT INTO usuarios (nombre, apellido, correo, password_hash, rol, estado)
         VALUES (?, ?, ?, ?, 'admin', 'activo')`,
        [nombre, apellido, correo, hash]
      );
      console.log(`Administrador creado: ${correo}`);
    }

    console.log(`  Correo:   ${correo}`);
    console.log(`  Password: ${passwordPlano} (guardada encriptada en la base de datos)`);
    process.exit(0);
  } catch (error) {
    console.error('Error con el usuario administrador:', error);
    process.exit(1);
  }
}

crearUsuarioAdmin();