// Crea o actualiza el usuario administrador. Se ejecuta con: npm run seed
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
require('dotenv').config();
const pool = require('./src/config/db');

const cuentasPrueba = [
  {
    nombre: 'Cliente',
    apellido: 'Prueba',
    correo: 'cliente@dulcecapricho.com',
    rol: 'cliente',
    variablePassword: 'SEED_CLIENTE_PASSWORD',
  },
  {
    nombre: 'Pastelero',
    apellido: 'Prueba',
    correo: 'pastelero@dulcecapricho.com',
    rol: 'pastelero',
    variablePassword: 'SEED_PASTELERO_PASSWORD',
  },
  {
    nombre: 'Repartidor',
    apellido: 'Prueba',
    correo: 'repartidor@dulcecapricho.com',
    rol: 'repartidor',
    variablePassword: 'SEED_REPARTIDOR_PASSWORD',
  },
];

function hashBcryptValido(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash);
}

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
    console.log('  Contraseña actualizada (guardada encriptada en la base de datos)');

    for (const cuenta of cuentasPrueba) {
      const [usuarios] = await pool.query(
        'SELECT id_usuario, password_hash FROM usuarios WHERE correo = ?',
        [cuenta.correo]
      );
      const passwordConfigurada = process.env[cuenta.variablePassword];
      const resetearTodas = process.env.SEED_RESET_ROLE_PASSWORDS === 'true';
      const necesitaPassword = resetearTodas || usuarios.length === 0 ||
        !hashBcryptValido(usuarios[0].password_hash);
      const passwordDePrueba = passwordConfigurada || (necesitaPassword ? crypto.randomBytes(18).toString('hex') : null);

      if (usuarios.length === 0) {
        const hash = await bcrypt.hash(passwordDePrueba, 10);
        await pool.query(
          `INSERT INTO usuarios (nombre, apellido, correo, password_hash, rol, estado)
           VALUES (?, ?, ?, ?, ?, 'activo')`,
          [cuenta.nombre, cuenta.apellido, cuenta.correo, hash, cuenta.rol]
        );
      } else {
        const campos = passwordDePrueba
          ? 'password_hash = ?, rol = ?, estado = ?'
          : 'rol = ?, estado = ?';
        const valores = passwordDePrueba
          ? [await bcrypt.hash(passwordDePrueba, 10), cuenta.rol, 'activo', cuenta.correo]
          : [cuenta.rol, 'activo', cuenta.correo];
        await pool.query(
          `UPDATE usuarios SET ${campos} WHERE correo = ?`,
          valores
        );
      }

      console.log(`Cuenta ${cuenta.rol}: ${cuenta.correo}`);
      if (passwordDePrueba) {
        console.log(`  Contraseña de prueba: ${passwordDePrueba}`);
      } else {
        console.log('  Se conservó la contraseña existente');
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('Error con el usuario administrador:', error);
    process.exit(1);
  }
}

crearUsuarioAdmin();