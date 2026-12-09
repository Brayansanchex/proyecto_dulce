const pool = require('../config/db');

// Valores permitidos segun el ENUM de la tabla pedidos
const ESTADOS = ['pendiente', 'en_preparacion', 'listo', 'enviado', 'entregado', 'cancelado'];
// Un pedido entregado o cancelado ya no se modifica
const ESTADOS_CERRADOS = ['entregado', 'cancelado'];
const METODOS_PAGO = ['efectivo', 'transferencia', 'tarjeta', 'pasarela'];
const COSTO_ENVIO = 5000;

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
    const filtrosPorRol = {
      cliente: ['p.id_usuario = ?', req.usuario.id],
      pastelero: ['p.id_pastelero = ?', req.usuario.id],
      repartidor: ['p.id_repartidor = ?', req.usuario.id],
    };
    const filtro = req.usuario.rol === 'admin' ? null : filtrosPorRol[req.usuario.rol];
    if (req.usuario.rol !== 'admin' && !filtro) {
      return res.status(403).json({ mensaje: 'No tienes permisos para ver pedidos' });
    }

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
       ${filtro ? `WHERE ${filtro[0]}` : ''}
       ORDER BY p.fecha_pedido DESC, p.id_pedido DESC`,
      filtro ? [filtro[1]] : []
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
    const usuario = req.usuario;
    const autorizado = usuario.rol === 'admin' ||
      (usuario.rol === 'cliente' && pedido.id_usuario === usuario.id) ||
      (usuario.rol === 'pastelero' && pedido.id_pastelero === usuario.id) ||
      (usuario.rol === 'repartidor' && pedido.id_repartidor === usuario.id);
    if (!autorizado) {
      return res.status(403).json({ mensaje: 'No tienes permisos para ver este pedido' });
    }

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

// POST /api/pedidos: crea un pedido a partir del carrito enviado por un cliente
async function crear(req, res) {
  const { direccion_entrega: direccion, metodo_pago: metodoPago, items } = req.body;
  if (typeof direccion !== 'string' || !direccion.trim() || direccion.trim().length > 255) {
    return res.status(400).json({ mensaje: 'La direccion de entrega es obligatoria y no puede superar 255 caracteres' });
  }
  if (!METODOS_PAGO.includes(metodoPago)) {
    return res.status(400).json({ mensaje: 'Metodo de pago no valido' });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    return res.status(400).json({ mensaje: 'El carrito debe tener entre 1 y 30 productos' });
  }

  const camposPersonalizacion = [
    ['sabor', 80],
    ['tamano', 50],
    ['relleno', 100],
    ['topping', 150],
    ['decoracion', 150],
    ['mensaje_personalizado', 150],
  ];
  for (const item of items) {
    if (!item || typeof item !== 'object' ||
        !Number.isInteger(Number(item.id_producto)) || Number(item.id_producto) < 1 ||
        !Number.isInteger(Number(item.cantidad)) || Number(item.cantidad) < 1 || Number(item.cantidad) > 99) {
      return res.status(400).json({ mensaje: 'Cada producto debe tener un identificador y una cantidad valida' });
    }
    for (const [campo, limite] of camposPersonalizacion) {
      if (item[campo] != null && (typeof item[campo] !== 'string' || item[campo].length > limite)) {
        return res.status(400).json({ mensaje: `El campo ${campo} no puede superar ${limite} caracteres` });
      }
    }
  }

  const conexion = await pool.getConnection();
  let transaccionIniciada = false;
  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [carrito] = await conexion.query(
      "INSERT INTO carrito (id_usuario, estado) VALUES (?, 'activo')",
      [req.usuario.id]
    );
    const idCarrito = carrito.insertId;
    let totalCentavos = 0;

    for (const item of items) {
      const idProducto = Number(item.id_producto);
      const cantidad = Number(item.cantidad);
      const [productos] = await conexion.query(
        `SELECT p.id_producto, p.precio, p.stock
         FROM productos p
         JOIN categorias c ON c.id_categoria = p.id_categoria
         WHERE p.id_producto = ? AND p.estado = 'disponible'
           AND c.estado = 'activa' AND p.stock > 0
         FOR UPDATE`,
        [idProducto]
      );
      if (productos.length === 0) {
        const error = new Error(`El producto ${idProducto} ya no esta disponible`);
        error.statusCode = 409;
        throw error;
      }
      const producto = productos[0];
      if (Number(producto.stock) < cantidad) {
        const error = new Error(`No hay suficiente stock para el producto ${idProducto}`);
        error.statusCode = 409;
        throw error;
      }

      const precioCentavos = Math.round(Number(producto.precio) * 100);
      const subtotalCentavos = precioCentavos * cantidad;
      totalCentavos += subtotalCentavos;
      await conexion.query(
        `INSERT INTO detalle_carrito
          (id_carrito, id_producto, cantidad, precio_unitario, subtotal,
           sabor, tamano, relleno, topping, decoracion, mensaje_personalizado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idCarrito,
          idProducto,
          cantidad,
          precioCentavos / 100,
          subtotalCentavos / 100,
          ...camposPersonalizacion.map(([campo]) => item[campo]?.trim() || null),
        ]
      );

      const nuevoStock = Number(producto.stock) - cantidad;
      await conexion.query(
        'UPDATE productos SET stock = ?, estado = ? WHERE id_producto = ?',
        [nuevoStock, nuevoStock === 0 ? 'agotado' : 'disponible', idProducto]
      );
    }

    const total = (totalCentavos + COSTO_ENVIO * 100) / 100;
    const [pedido] = await conexion.query(
      `INSERT INTO pedidos
        (id_carrito, id_usuario, direccion_entrega, costo_envio, total, estado)
       VALUES (?, ?, ?, ?, ?, 'pendiente')`,
      [idCarrito, req.usuario.id, direccion.trim(), COSTO_ENVIO, total]
    );
    await conexion.query(
      `INSERT INTO pagos (id_pedido, metodo_pago, monto, estado)
       VALUES (?, ?, ?, 'pendiente')`,
      [pedido.insertId, metodoPago, total]
    );
    await conexion.query(
      "UPDATE carrito SET estado = 'procesado' WHERE id_carrito = ?",
      [idCarrito]
    );
    await conexion.commit();
    transaccionIniciada = false;

    return res.status(201).json({
      mensaje: 'Pedido creado correctamente',
      id_pedido: pedido.insertId,
      total,
    });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    if (error.statusCode) {
      return res.status(error.statusCode).json({ mensaje: error.message });
    }
    console.error('Error creando pedido:', error);
    return res.status(500).json({ mensaje: 'error del servidor al crear el pedido' });
  } finally {
    conexion.release();
  }
}

// PATCH /api/pedidos/:id/estado: actualizacion restringida al personal asignado
async function cambiarEstadoAsignado(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body;
  const { id: idUsuario, rol } = req.usuario;
  const transiciones = rol === 'pastelero'
    ? { pendiente: 'en_preparacion', en_preparacion: 'listo' }
    : { listo: 'enviado', enviado: 'entregado' };
  const columnaAsignacion = rol === 'pastelero' ? 'id_pastelero' : 'id_repartidor';

  try {
    const [pedidos] = await pool.query(
      `SELECT estado FROM pedidos WHERE id_pedido = ? AND ${columnaAsignacion} = ?`,
      [id, idUsuario]
    );
    if (pedidos.length === 0) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado o no asignado a tu cuenta' });
    }
    const estadoActual = pedidos[0].estado;
    if (estado === estadoActual) {
      return res.json({ mensaje: 'El pedido ya tiene ese estado' });
    }
    if (transiciones[estadoActual] !== estado) {
      return res.status(400).json({ mensaje: 'No puedes cambiar el pedido a ese estado' });
    }

    const [resultado] = await pool.query(
      'UPDATE pedidos SET estado = ? WHERE id_pedido = ? AND estado = ?',
      [estado, id, estadoActual]
    );
    if (resultado.affectedRows === 0) {
      return res.status(409).json({ mensaje: 'El pedido cambió mientras lo actualizabas. Vuelve a cargarlo.' });
    }
    return res.json({ mensaje: 'Estado del pedido actualizado' });
  } catch (error) {
    console.error('Error actualizando estado del pedido asignado:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el pedido' });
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

module.exports = { listar, obtener, crear, actualizar, cambiarEstadoAsignado };