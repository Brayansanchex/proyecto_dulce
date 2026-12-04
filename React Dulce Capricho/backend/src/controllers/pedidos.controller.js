const pool = require('../config/db');

// Valores permitidos segun el ENUM de la tabla pedidos
const ESTADOS = ['pendiente', 'en_preparacion', 'listo', 'enviado', 'entregado', 'cancelado'];
// Un pedido entregado o cancelado ya no se modifica
const ESTADOS_CERRADOS = ['entregado', 'cancelado'];

// mysql2 devuelve los DECIMAL como texto; los pasamos a numero
function numerosPedido(fila) {
  return { ...fila, costo_envio: Number(fila.costo_envio), total: Number(fila.total) };
}

// Convierte '' / undefined en null y el resto en numero
function idONull(valor) {
  return valor === '' || valor === undefined || valor === null ? null : Number(valor);
}

// Revisa que el usuario elegido exista, tenga el rol correcto y este activo
async function personalInvalido(idUsuario, rol, idActual, nombreRol) {
  if (idUsuario === null) return null; // sin asignar
  if (idUsuario === idActual) return null; // no cambia: no se vuelve a validar
  const [filas] = await pool.query(
    "SELECT id_usuario FROM usuarios WHERE id_usuario = ? AND rol = ? AND estado = 'activo'",
    [idUsuario, rol]
  );
  return filas.length > 0 ? null : `El ${nombreRol} elegido no existe o esta inactivo`;
}

// GET /api/pedidos: lista con cliente, personal asignado, unidades y estado del pago
async function listar(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT p.id_pedido, p.id_carrito, p.id_usuario,
              CONCAT(u.nombre, ' ', u.apellido) AS cliente,
              u.correo AS correo_cliente,
              p.fecha_pedido, p.direccion_entrega, p.costo_envio, p.total, p.estado,
              p.id_pastelero, CONCAT(pa.nombre, ' ', pa.apellido) AS pastelero,
              p.id_repartidor, CONCAT(re.nombre, ' ', re.apellido) AS repartidor,
              COALESCE((SELECT SUM(d.cantidad) FROM detalle_carrito d
                        WHERE d.id_carrito = p.id_carrito), 0) AS unidades,
              (SELECT pg.estado FROM pagos pg
               WHERE pg.id_pedido = p.id_pedido
               ORDER BY pg.id_pago DESC LIMIT 1) AS estado_pago
       FROM pedidos p
       JOIN usuarios u ON u.id_usuario = p.id_usuario
       LEFT JOIN usuarios pa ON pa.id_usuario = p.id_pastelero
       LEFT JOIN usuarios re ON re.id_usuario = p.id_repartidor
       ORDER BY p.fecha_pedido DESC, p.id_pedido DESC`
    );

    return res.json(filas.map((f) => ({ ...numerosPedido(f), unidades: Number(f.unidades) })));
  } catch (error) {
    console.error('Error listando pedidos:', error);
    return res.status(500).json({ mensaje: 'error del servidor al listar pedidos' });
  }
}

// GET /api/pedidos/:id: el pedido, sus productos (por el carrito) y sus pagos
async function obtener(req, res) {
  const id = Number(req.params.id);

  try {
    const [pedidos] = await pool.query(
      `SELECT p.id_pedido, p.id_carrito, p.id_usuario,
              CONCAT(u.nombre, ' ', u.apellido) AS cliente,
              u.correo AS correo_cliente, u.telefono AS telefono_cliente,
              p.fecha_pedido, p.direccion_entrega, p.costo_envio, p.total, p.estado,
              p.id_pastelero, CONCAT(pa.nombre, ' ', pa.apellido) AS pastelero,
              p.id_repartidor, CONCAT(re.nombre, ' ', re.apellido) AS repartidor
       FROM pedidos p
       JOIN usuarios u ON u.id_usuario = p.id_usuario
       LEFT JOIN usuarios pa ON pa.id_usuario = p.id_pastelero
       LEFT JOIN usuarios re ON re.id_usuario = p.id_repartidor
       WHERE p.id_pedido = ?`,
      [id]
    );

    if (pedidos.length === 0) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }
    const pedido = numerosPedido(pedidos[0]);

    const [items] = await pool.query(
      `SELECT d.id_detalle_carrito, d.id_producto, pr.nombre_producto,
              d.cantidad, d.precio_unitario, d.subtotal,
              d.sabor, d.tamano, d.relleno, d.topping, d.decoracion, d.mensaje_personalizado
       FROM detalle_carrito d
       JOIN productos pr ON pr.id_producto = d.id_producto
       WHERE d.id_carrito = ?
       ORDER BY d.id_detalle_carrito`,
      [pedido.id_carrito]
    );

    const [pagos] = await pool.query(
      `SELECT id_pago, metodo_pago, referencia_pago, monto, estado, fecha_pago
       FROM pagos
       WHERE id_pedido = ?
       ORDER BY id_pago`,
      [id]
    );

    return res.json({
      pedido,
      items: items.map((i) => ({
        ...i,
        precio_unitario: Number(i.precio_unitario),
        subtotal: Number(i.subtotal),
      })),
      pagos: pagos.map((p) => ({ ...p, monto: Number(p.monto) })),
    });
  } catch (error) {
    console.error('Error obteniendo pedido:', error);
    return res.status(500).json({ mensaje: 'error del servidor al obtener el pedido' });
  }
}

// PATCH /api/pedidos/:id: cambia el estado y asigna pastelero y repartidor
async function actualizar(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body;
  const idPastelero = idONull(req.body.id_pastelero);
  const idRepartidor = idONull(req.body.id_repartidor);

  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ mensaje: 'Estado no valido' });
  }

  try {
    const [actual] = await pool.query(
      'SELECT estado, id_pastelero, id_repartidor FROM pedidos WHERE id_pedido = ?',
      [id]
    );

    if (actual.length === 0) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }
    if (ESTADOS_CERRADOS.includes(actual[0].estado)) {
      return res.status(409).json({ mensaje: `El pedido ya esta ${actual[0].estado} y no se puede modificar` });
    }

    const errorPastelero = await personalInvalido(idPastelero, 'pastelero', actual[0].id_pastelero, 'pastelero');
    if (errorPastelero) return res.status(400).json({ mensaje: errorPastelero });

    const errorRepartidor = await personalInvalido(idRepartidor, 'repartidor', actual[0].id_repartidor, 'repartidor');
    if (errorRepartidor) return res.status(400).json({ mensaje: errorRepartidor });

    await pool.query(
      'UPDATE pedidos SET estado = ?, id_pastelero = ?, id_repartidor = ? WHERE id_pedido = ?',
      [estado, idPastelero, idRepartidor, id]
    );
    return res.json({ mensaje: 'Pedido actualizado' });
  } catch (error) {
    console.error('Error actualizando pedido:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el pedido' });
  }
}

module.exports = { listar, obtener, actualizar };