/**
 * aqui vive la logica de negocio del login: recibir email
 * y contraseña, buscar el usuario en mysql, comparar la contraseña
 * encriptada y devolver un token JWT si todo es correcto.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIPOS_DOCUMENTO = ['CC', 'CE', 'TI', 'Pasaporte', 'NIT'];

function tokenPara(usuario) {
  return jwt.sign(
    { id: usuario.id_usuario, email: usuario.correo, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function datosPublicos(usuario) {
  return {
    id: usuario.id_usuario,
    nombres: usuario.nombre,
    apellidos: usuario.apellido,
    email: usuario.correo,
    rol: usuario.rol,
  };
}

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

    return res.json({
      token: tokenPara(usuario),
      usuario: datosPublicos(usuario),
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ mensaje: 'error del servidor al iniciar sesion' });
  }
}

// POST /api/auth/registro: solo crea cuentas de cliente, nunca roles internos
async function registro(req, res) {
  const nombre = typeof req.body.nombre === 'string' ? req.body.nombre.trim() : '';
  const apellido = typeof req.body.apellido === 'string' ? req.body.apellido.trim() : '';
  const tipoDocumento = typeof req.body.tipo_documento === 'string' ? req.body.tipo_documento.trim() : '';
  const numeroDocumento = typeof req.body.numero_documento === 'string'
    ? req.body.numero_documento.trim()
    : '';
  const fechaNacimiento = typeof req.body.fecha_nacimiento === 'string'
    ? req.body.fecha_nacimiento.trim()
    : '';
  const telefono = typeof req.body.telefono === 'string' ? req.body.telefono.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const ciudad = typeof req.body.ciudad === 'string' ? req.body.ciudad.trim() : '';
  const direccion = typeof req.body.direccion === 'string' ? req.body.direccion.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!nombre || nombre.length > 100) {
    return res.status(400).json({ mensaje: 'Escribe tu nombre (máximo 100 caracteres)' });
  }
  if (!apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: 'Escribe tu apellido (máximo 100 caracteres)' });
  }
  if (!TIPOS_DOCUMENTO.includes(tipoDocumento)) {
    return res.status(400).json({ mensaje: 'Selecciona un tipo de documento válido' });
  }
  if (!numeroDocumento || numeroDocumento.length > 30) {
    return res.status(400).json({ mensaje: 'Escribe tu número de documento (máximo 30 caracteres)' });
  }
  const fechaNacimientoValida = /^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento) &&
    !Number.isNaN(Date.parse(`${fechaNacimiento}T00:00:00Z`)) &&
    new Date(`${fechaNacimiento}T00:00:00Z`).toISOString().slice(0, 10) === fechaNacimiento;
  const hoy = new Date().toISOString().slice(0, 10);
  if (!fechaNacimientoValida || fechaNacimiento > hoy) {
    return res.status(400).json({ mensaje: 'Escribe una fecha de nacimiento válida' });
  }
  if (!telefono || telefono.length > 20) {
    return res.status(400).json({ mensaje: 'Escribe tu teléfono (máximo 20 caracteres)' });
  }
  if (!REGEX_CORREO.test(email) || email.length > 150) {
    return res.status(400).json({ mensaje: 'Escribe un correo electrónico válido' });
  }
  if (!ciudad || ciudad.length > 100) {
    return res.status(400).json({ mensaje: 'Escribe tu ciudad (máximo 100 caracteres)' });
  }
  if (!direccion || direccion.length > 255) {
    return res.status(400).json({ mensaje: 'Escribe tu dirección (máximo 255 caracteres)' });
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener entre 8 y 72 bytes' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const [resultado] = await pool.query(
      `INSERT INTO usuarios
        (nombre, apellido, tipo_documento, numero_documento, fecha_nacimiento,
         telefono, correo, password_hash, ciudad, direccion, rol, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cliente', 'activo')`,
      [
        nombre,
        apellido,
        tipoDocumento,
        numeroDocumento,
        fechaNacimiento,
        telefono,
        email,
        hash,
        ciudad,
        direccion,
      ]
    );
    const usuario = {
      id_usuario: resultado.insertId,
      nombre,
      apellido,
      correo: email,
      rol: 'cliente',
    };

    return res.status(201).json({
      mensaje: 'Registro exitoso',
      token: tokenPara(usuario),
      usuario: datosPublicos(usuario),
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      if (String(error.sqlMessage || '').includes('numero_documento')) {
        return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese número de documento' });
      }
      return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo' });
    }
    console.error('Error registrando cliente:', error);
    return res.status(500).json({ mensaje: 'No se pudo completar el registro' });
  }
}

// GET /api/auth/perfil: ruta protegida de ejemplo
async function perfil(req, res) {
  return res.json({ usuario: req.usuario });
}

module.exports = { login, registro, perfil };