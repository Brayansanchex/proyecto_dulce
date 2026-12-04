/**
 * aqui vive la logica de negocio del login: recibir email
 * y contraseña, buscar el usuario en mysql, comparar la contraseña
 * encriptada y devolver un token JWT si todo es correcto.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

// POST /api/auth/login: recibe { email, password } y devuelve { token, usuario }
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ mensaje: 'el correo y la contraseña son obligatorios' });
    }

    const [filas] = await pool.query(
      `SELECT id_usuario, nombre, apellido, correo, password_hash, rol, estado
       FROM usuarios
       WHERE correo = ? LIMIT 1`,
      [email]
    );

    if (filas.length === 0) {
      return res.status(401).json({ mensaje: 'correo o contraseña incorrectos' });
    }

    const usuario = filas[0];

    if (usuario.estado !== 'activo') {
      return res.status(403).json({ mensaje: 'este usuario esta desactivado. contacte al administrador' });
    }

    const passwordCorrecta = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordCorrecta) {
      return res.status(401).json({ mensaje: 'correo o contraseña incorrectos' });
    }

    const token = jwt.sign(
      { id: usuario.id_usuario, email: usuario.correo, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    // Se devuelven las claves nombres/apellidos para no tocar el frontend
    return res.json({
      token,
      usuario: {
        id: usuario.id_usuario,
        nombres: usuario.nombre,
        apellidos: usuario.apellido,
        email: usuario.correo,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ mensaje: 'error del servidor al iniciar sesion' });
  }
}

// GET /api/auth/perfil: ruta protegida de ejemplo
async function perfil(req, res) {
  return res.json({ usuario: req.usuario });
}

module.exports = { login, perfil };