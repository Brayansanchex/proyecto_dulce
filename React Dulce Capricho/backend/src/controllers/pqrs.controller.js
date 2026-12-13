const pool = require('../config/db');

const TIPOS = ['peticion', 'queja', 'reclamo', 'sugerencia'];
const ESTADOS = ['pendiente', 'en_revision', 'respondida', 'cerrada'];
const COLUMNAS = `q.id_pqrs, q.id_usuario, q.id_pedido, q.tipo, q.asunto,
                  q.descripcion, q.estado, q.respuesta, q.fecha_creacion,
                  q.fecha_actualizacion`;

function validarContenido(body) {
  const { tipo, asunto, descripcion } = body;
  if (!TIPOS.includes(tipo)) return 'Selecciona un tipo de PQRS válido';
  if (typeof asunto !== 'string' || !asunto.trim()) return 'El asunto es obligatorio';
  if (asunto.trim().length > 120) return 'El asunto no puede superar 120 caracteres';
  if (typeof descripcion !== 'string' || !descripcion.trim()) {
    return 'La descripción es obligatoria';
  }
  if (descripcion.trim().length > 5000) return 'La descripción no puede superar 5000 caracteres';
  return null;
}

function respuestaNormalizada(valor) {
  if (valor == null) return null;
  return typeof valor === 'string' ? valor.trim() : null;
}

async function listar(req, res) {
  try {
    const esAdmin = req.usuario.rol === 'admin';
    const [filas] = await pool.query(
      `SELECT ${COLUMNAS}, CONCAT(u.nombre, ' ', u.apellido) AS cliente,
              u.correo AS correo_cliente, p.estado AS estado_pedido
       FROM pqrs q
       JOIN usuarios u ON u.id_usuario = q.id_usuario
       LEFT JOIN pedidos p ON p.id_pedido = q.id_pedido
       ${esAdmin ? '' : 'WHERE q.id_usuario = ?'}
       ORDER BY q.fecha_actualizacion DESC, q.id_pqrs DESC`,
      esAdmin ? [] : [req.usuario.id]
    );
    return res.json(filas);
  } catch (error) {
    console.error('Error listando PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las PQRS' });
  }
}

async function obtener(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador de PQRS no es válido' });
  }

  try {
    const esAdmin = req.usuario.rol === 'admin';
    const [filas] = await pool.query(
      `SELECT ${COLUMNAS}, CONCAT(u.nombre, ' ', u.apellido) AS cliente,
              u.correo AS correo_cliente, p.estado AS estado_pedido
       FROM pqrs q
       JOIN usuarios u ON u.id_usuario = q.id_usuario
       LEFT JOIN pedidos p ON p.id_pedido = q.id_pedido
       WHERE q.id_pqrs = ? ${esAdmin ? '' : 'AND q.id_usuario = ?'}`,
      esAdmin ? [id] : [id, req.usuario.id]
    );
    if (!filas.length) return res.status(404).json({ mensaje: 'PQRS no encontrada' });
    return res.json(filas[0]);
  } catch (error) {
    console.error('Error obteniendo PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudo cargar la PQRS' });
  }
}

async function crear(req, res) {
  const errorValidacion = validarContenido(req.body);
  if (errorValidacion) return res.status(400).json({ mensaje: errorValidacion });

  const idPedido = req.body.id_pedido == null || req.body.id_pedido === ''
    ? null
    : Number(req.body.id_pedido);
  if (idPedido !== null && (!Number.isInteger(idPedido) || idPedido < 1)) {
    return res.status(400).json({ mensaje: 'El pedido seleccionado no es válido' });
  }

  try {
    if (idPedido !== null) {
      const [pedidos] = await pool.query(
        'SELECT id_pedido FROM pedidos WHERE id_pedido = ? AND id_usuario = ?',
        [idPedido, req.usuario.id]
      );
      if (!pedidos.length) {
        return res.status(400).json({ mensaje: 'Solo puedes asociar pedidos de tu cuenta' });
      }
    }

    const [resultado] = await pool.query(
      `INSERT INTO pqrs (id_usuario, id_pedido, tipo, asunto, descripcion)
       VALUES (?, ?, ?, ?, ?)`,
      [req.usuario.id, idPedido, req.body.tipo, req.body.asunto.trim(), req.body.descripcion.trim()]
    );
    return res.status(201).json({ mensaje: 'PQRS creada', id_pqrs: resultado.insertId });
  } catch (error) {
    console.error('Error creando PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudo crear la PQRS' });
  }
}

async function actualizar(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador de PQRS no es válido' });
  }
  const errorValidacion = validarContenido(req.body);
  if (errorValidacion) return res.status(400).json({ mensaje: errorValidacion });

  const idPedido = req.body.id_pedido == null || req.body.id_pedido === ''
    ? null
    : Number(req.body.id_pedido);
  if (idPedido !== null && (!Number.isInteger(idPedido) || idPedido < 1)) {
    return res.status(400).json({ mensaje: 'El pedido seleccionado no es válido' });
  }

  try {
    if (idPedido !== null) {
      const [pedidos] = await pool.query(
        'SELECT id_pedido FROM pedidos WHERE id_pedido = ? AND id_usuario = ?',
        [idPedido, req.usuario.id]
      );
      if (!pedidos.length) {
        return res.status(400).json({ mensaje: 'Solo puedes asociar pedidos de tu cuenta' });
      }
    }

    const [resultado] = await pool.query(
      `UPDATE pqrs
       SET id_pedido = ?, tipo = ?, asunto = ?, descripcion = ?
       WHERE id_pqrs = ? AND id_usuario = ? AND estado = 'pendiente'`,
      [idPedido, req.body.tipo, req.body.asunto.trim(), req.body.descripcion.trim(), id, req.usuario.id]
    );
    if (!resultado.affectedRows) {
      const [existente] = await pool.query(
        "SELECT id_pqrs, estado FROM pqrs WHERE id_pqrs = ? AND id_usuario = ?",
        [id, req.usuario.id]
      );
      if (!existente.length) return res.status(404).json({ mensaje: 'PQRS no encontrada' });
      if (existente[0].estado !== 'pendiente') {
        return res.status(409).json({ mensaje: 'Solo puedes editar PQRS que sigan pendientes' });
      }
    }
    return res.json({ mensaje: 'PQRS actualizada' });
  } catch (error) {
    console.error('Error actualizando PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la PQRS' });
  }
}

async function eliminar(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador de PQRS no es válido' });
  }

  try {
    const [resultado] = await pool.query(
      `UPDATE pqrs
       SET estado = 'eliminada'
       WHERE id_pqrs = ? AND id_usuario = ? AND estado = 'pendiente'`,
      [id, req.usuario.id]
    );
    if (!resultado.affectedRows) {
      const [existente] = await pool.query(
        'SELECT id_pqrs FROM pqrs WHERE id_pqrs = ? AND id_usuario = ?',
        [id, req.usuario.id]
      );
      return existente.length
        ? res.status(409).json({ mensaje: 'Solo puedes eliminar PQRS que sigan pendientes' })
        : res.status(404).json({ mensaje: 'PQRS no encontrada' });
    }
    return res.json({ mensaje: 'PQRS archivada' });
  } catch (error) {
    console.error('Error archivando PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudo archivar la PQRS' });
  }
}

async function responder(req, res) {
  const id = Number(req.params.id);
  const { estado, respuesta } = req.body;
  const textoRespuesta = respuestaNormalizada(respuesta);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador de PQRS no es válido' });
  }
  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ mensaje: 'Selecciona un estado válido' });
  }
  if (respuesta != null && typeof respuesta !== 'string') {
    return res.status(400).json({ mensaje: 'La respuesta debe ser texto' });
  }
  if (textoRespuesta && textoRespuesta.length > 5000) {
    return res.status(400).json({ mensaje: 'La respuesta no puede superar 5000 caracteres' });
  }
  if (estado === 'respondida' && !textoRespuesta) {
    return res.status(400).json({ mensaje: 'Escribe una respuesta antes de marcar como respondida' });
  }

  try {
    const [resultado] = await pool.query(
      `UPDATE pqrs SET estado = ?, respuesta = ?
       WHERE id_pqrs = ? AND estado <> 'eliminada'`,
      [estado, textoRespuesta, id]
    );
    if (!resultado.affectedRows) {
      const [existente] = await pool.query(
        'SELECT id_pqrs, estado FROM pqrs WHERE id_pqrs = ?',
        [id]
      );
      if (!existente.length || existente[0].estado === 'eliminada') {
        return res.status(404).json({ mensaje: 'PQRS no encontrada' });
      }
    }
    return res.json({ mensaje: 'PQRS actualizada' });
  } catch (error) {
    console.error('Error respondiendo PQRS:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la PQRS' });
  }
}

module.exports = { listar, obtener, crear, actualizar, eliminar, responder };
