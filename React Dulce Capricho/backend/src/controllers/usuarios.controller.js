const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Valores permitidos segun los ENUM de la tabla usuarios
const ROLES = ['admin', 'cliente', 'pastelero', 'repartidor'];
const ESTADOS = ['activo', 'inactivo'];
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Columnas que se envian al frontend (nunca password_hash)
const COLUMNAS = `id_usuario, nombre, apellido, tipo_documento, numero_documento,
                  telefono, correo, ciudad, direccion, rol, estado, fecha_registro`;

// Texto vacio -> null (asi numero_documento no choca con la restriccion UNIQUE)
function textoONull(valor) {
  const texto = String(valor ?? '').trim();
  return texto === '' ? null : texto;
}

// Indica si llego una contraseña escrita
function hayPassword(password) {
  return password !== undefined && password !== null && String(password) !== '';
}

// Revisa los datos del formulario; devuelve un mensaje de error o null
function validarUsuario(body, esCreacion) {
  const {
    nombre, apellido, tipo_documento, numero_documento,
    telefono, correo, password, ciudad, direccion, rol, estado,
  } = body;

  if (!nombre || !String(nombre).trim()) return 'El nombre es obligatorio';
  if (String(nombre).trim().length > 100) return 'El nombre no puede pasar de 100 caracteres';
  if (!apellido || !String(apellido).trim()) return 'El apellido es obligatorio';
  if (String(apellido).trim().length > 100) return 'El apellido no puede pasar de 100 caracteres';
  if (!correo || !REGEX_CORREO.test(String(correo).trim())) return 'Escribe un correo valido';
  if (String(correo).trim().length > 150) return 'El correo no puede pasar de 150 caracteres';
  if (!ROLES.includes(rol)) return 'Rol no valido';
  if (estado && !ESTADOS.includes(estado)) return 'Estado no valido';

  if (esCreacion && !hayPassword(password)) return 'La contraseña es obligatoria';
  if (hayPassword(password) && String(password).length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres';
  }

  if (tipo_documento && String(tipo_documento).length > 30) return 'El tipo de documento es demasiado largo';
  if (numero_documento && String(numero_documento).length > 30) return 'El numero de documento es demasiado largo';
  if (telefono && String(telefono).length > 20) return 'El telefono no puede pasar de 20 caracteres';
  if (ciudad && String(ciudad).length > 100) return 'La ciudad no puede pasar de 100 caracteres';
  if (direccion && String(direccion).length > 255) return 'La direccion no puede pasar de 255 caracteres';
  return null;
}

// Mensaje segun cual restriccion UNIQUE choco (correo o numero_documento)
function mensajeDuplicado(error) {
  const detalle = String(error.sqlMessage || '');
  if (detalle.includes('numero_documento')) {
    return 'Ya existe un usuario con ese numero de documento';
  }
  return 'Ya existe un usuario con ese correo';
}

// El admin que esta conectado no puede quitarse el rol ni desactivarse (se quedaria sin acceso)
function esAutoBloqueo(req, id, rol, estado) {
  return id === req.usuario.id && (rol !== 'admin' || estado !== 'activo');
}

// GET /api/usuarios
async function listar(req, res) {
  try {
    const [filas] = await pool.query(`SELECT ${COLUMNAS} FROM usuarios ORDER BY id_usuario`);
    return res.json(filas);
  } catch (error) {
    console.error('Error listando usuarios:', error);
    return res.status(500).json({ mensaje: 'error del servidor al listar usuarios' });
  }
}

// POST /api/usuarios
async function crear(req, res) {
  const errorValidacion = validarUsuario(req.body, true);
  if (errorValidacion) {
    return res.status(400).json({ mensaje: errorValidacion });
  }

  const {
    nombre, apellido, tipo_documento, numero_documento,
    telefono, correo, password, ciudad, direccion, rol, estado,
  } = req.body;

  try {
    // La contraseña se guarda encriptada, nunca en texto plano
    const hash = await bcrypt.hash(String(password), 10);

    const [resultado] = await pool.query(
      `INSERT INTO usuarios
        (nombre, apellido, tipo_documento, numero_documento, telefono,
         correo, password_hash, ciudad, direccion, rol, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(nombre).trim(),
        String(apellido).trim(),
        textoONull(tipo_documento),
        textoONull(numero_documento),
        textoONull(telefono),
        String(correo).trim().toLowerCase(),
        hash,
        textoONull(ciudad),
        textoONull(direccion),
        rol,
        estado || 'activo',
      ]
    );
    return res.status(201).json({ mensaje: 'Usuario creado', id_usuario: resultado.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensaje: mensajeDuplicado(error) });
    }
    console.error('Error creando usuario:', error);
    return res.status(500).json({ mensaje: 'error del servidor al crear el usuario' });
  }
}

// PUT /api/usuarios/:id (la contraseña solo cambia si se escribe una nueva)
async function actualizar(req, res) {
  const id = Number(req.params.id);

  const errorValidacion = validarUsuario(req.body, false);
  if (errorValidacion) {
    return res.status(400).json({ mensaje: errorValidacion });
  }

  const {
    nombre, apellido, tipo_documento, numero_documento,
    telefono, correo, password, ciudad, direccion, rol, estado,
  } = req.body;

  if (esAutoBloqueo(req, id, rol, estado || 'activo')) {
    return res.status(400).json({
      mensaje: 'No puedes quitarte el rol de admin ni desactivar tu propio usuario',
    });
  }

  try {
    const campos = [
      'nombre = ?', 'apellido = ?', 'tipo_documento = ?', 'numero_documento = ?',
      'telefono = ?', 'correo = ?', 'ciudad = ?', 'direccion = ?', 'rol = ?', 'estado = ?',
    ];
    const valores = [
      String(nombre).trim(),
      String(apellido).trim(),
      textoONull(tipo_documento),
      textoONull(numero_documento),
      textoONull(telefono),
      String(correo).trim().toLowerCase(),
      textoONull(ciudad),
      textoONull(direccion),
      rol,
      estado || 'activo',
    ];

    if (hayPassword(password)) {
      campos.push('password_hash = ?');
      valores.push(await bcrypt.hash(String(password), 10));
    }

    valores.push(id);

    const [resultado] = await pool.query(
      `UPDATE usuarios SET ${campos.join(', ')} WHERE id_usuario = ?`,
      valores
    );

    if (resultado.affectedRows === 0) {
      const [existente] = await pool.query(
        'SELECT id_usuario FROM usuarios WHERE id_usuario = ?',
        [id]
      );
      if (!existente.length) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    return res.json({ mensaje: 'Usuario actualizado' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensaje: mensajeDuplicado(error) });
    }
    console.error('Error actualizando usuario:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el usuario' });
  }
}

// PATCH /api/usuarios/:id/estado: activa o desactiva (no se borra: tiene pedidos y carritos)
async function cambiarEstado(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body;

  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ mensaje: 'Estado no valido' });
  }
  if (id === req.usuario.id && estado !== 'activo') {
    return res.status(400).json({ mensaje: 'No puedes desactivar tu propio usuario' });
  }

  try {
    const [resultado] = await pool.query(
      'UPDATE usuarios SET estado = ? WHERE id_usuario = ?',
      [estado, id]
    );

    if (resultado.affectedRows === 0) {
      const [existente] = await pool.query(
        'SELECT id_usuario FROM usuarios WHERE id_usuario = ?',
        [id]
      );
      if (!existente.length) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    return res.json({ mensaje: `Usuario marcado como ${estado}` });
  } catch (error) {
    console.error('Error cambiando estado de usuario:', error);
    return res.status(500).json({ mensaje: 'error del servidor al cambiar el estado' });
  }
}

module.exports = { listar, crear, actualizar, cambiarEstado };