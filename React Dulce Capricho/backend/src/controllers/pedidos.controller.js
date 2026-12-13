const pool = require('../config/db');
const { toppingsCatalogo } = require('../data/catalogoNormalizado');

// Valores permitidos segun el ENUM de la tabla pedidos
const ESTADOS = ['pendiente', 'en_preparacion', 'listo', 'enviado', 'entregado', 'cancelado'];
// Un pedido entregado o cancelado ya no se modifica
const ESTADOS_CERRADOS = ['entregado', 'cancelado'];
const METODOS_PAGO = ['efectivo', 'transferencia', 'tarjeta', 'pasarela'];
const COSTO_ENVIO = 5000;
const PRECIOS_TOPPINGS = new Map(
  toppingsCatalogo.map((topping) => [topping.nombre.toLocaleLowerCase('es-CO'), topping.precio])
);

function obtenerPrecioTopping(nombre) {
  if (!nombre?.trim()) return 0;
  const precio = PRECIOS_TOPPINGS.get(nombre.trim().toLocaleLowerCase('es-CO'));
  return precio === undefined ? null : precio;
}

// mysql2 devuelve los DECIMAL como texto; los pasamos a numero
function numerosPedido(fila) {
  return { ...fila, costo_envio: Number(fila.costo_envio), total: Number(fila.total) };
}

function pagoPermiteProcesar(pago) {
  return pago.estado_pago === 'aprobado' ||
    (pago.metodo_pago === 'efectivo' && pago.estado_pago === 'pendiente');
}

async function asignarRolDisponible(conexion, idPedido, rol, columnaAsignacion) {
  const [pedido] = await conexion.query(
    `SELECT ${columnaAsignacion} FROM pedidos WHERE id_pedido = ? FOR UPDATE`,
    [idPedido]
  );
  if (pedido.length === 0) return null;
  if (pedido[0][columnaAsignacion]) return Number(pedido[0][columnaAsignacion]);

  const [usuarios] = await conexion.query(
    `SELECT u.id_usuario, COUNT(p.id_pedido) AS carga
     FROM usuarios u
     LEFT JOIN pedidos p
       ON p.${columnaAsignacion} = u.id_usuario
       AND p.estado NOT IN ('entregado', 'cancelado')
     WHERE u.rol = ? AND u.estado = 'activo'
     GROUP BY u.id_usuario
     ORDER BY carga, u.id_usuario
     LIMIT 1`,
    [rol]
  );
  if (usuarios.length === 0) return null;

  await conexion.query(
    `UPDATE pedidos SET ${columnaAsignacion} = ? WHERE id_pedido = ?`,
    [usuarios[0].id_usuario, idPedido]
  );
  return Number(usuarios[0].id_usuario);
}

async function asignarPersonalDisponible(conexion, idPedido) {
  const idPastelero = await asignarRolDisponible(conexion, idPedido, 'pastelero', 'id_pastelero');
  const idRepartidor = await asignarRolDisponible(conexion, idPedido, 'repartidor', 'id_repartidor');
  return { id_pastelero: idPastelero, id_repartidor: idRepartidor };
}

// Convierte '' / undefined en null y el resto en numero
function idONull(valor) {
  return valor === '' || valor === undefined || valor === null ? null : Number(valor);
}

async function restaurarInventarioPedido(conexion, idCarrito) {
  const [detalles] = await conexion.query(
    `SELECT id_producto, cantidad
     FROM detalle_carrito
     WHERE id_carrito = ?
     ORDER BY id_producto, id_detalle_carrito
     FOR UPDATE`,
    [idCarrito]
  );

  for (const detalle of detalles) {
    const [productos] = await conexion.query(
      'SELECT stock, estado FROM productos WHERE id_producto = ? FOR UPDATE',
      [detalle.id_producto]
    );
    if (productos.length === 0) {
      throw new Error(`No se encontró el producto ${detalle.id_producto} para restaurar el inventario`);
    }

    const stock = Number(productos[0].stock) + Number(detalle.cantidad);
    const estadoProducto = productos[0].estado === 'inactivo' ||
      (productos[0].estado === 'agotado' && Number(productos[0].stock) > 0)
      ? productos[0].estado
      : stock > 0 ? 'disponible' : 'agotado';
    await conexion.query(
      'UPDATE productos SET stock = ?, estado = ? WHERE id_producto = ?',
      [stock, estadoProducto, detalle.id_producto]
    );
  }
}

async function archivarPedidoPendiente(conexion, idPedido, idCarrito, idPago) {
  await restaurarInventarioPedido(conexion, idCarrito);
  await conexion.query(
    "UPDATE pagos SET estado = 'cancelado', fecha_pago = NULL WHERE id_pago = ?",
    [idPago]
  );
  await conexion.query(
    "UPDATE pedidos SET estado = 'cancelado' WHERE id_pedido = ?",
    [idPedido]
  );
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
      pastelero: [
        "p.id_pastelero = ? AND EXISTS (SELECT 1 FROM pagos pg WHERE pg.id_pedido = p.id_pedido AND (pg.estado = 'aprobado' OR (pg.metodo_pago = 'efectivo' AND pg.estado = 'pendiente')))",
        req.usuario.id,
      ],
      repartidor: [
        "p.id_repartidor = ? AND EXISTS (SELECT 1 FROM pagos pg WHERE pg.id_pedido = p.id_pedido AND (pg.estado = 'aprobado' OR (pg.metodo_pago = 'efectivo' AND pg.estado = 'pendiente')))",
        req.usuario.id,
      ],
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
               ORDER BY pg.id_pago DESC LIMIT 1) AS estado_pago,
              (SELECT pg.metodo_pago FROM pagos pg
               WHERE pg.id_pedido = p.id_pedido
               ORDER BY pg.id_pago DESC LIMIT 1) AS metodo_pago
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
              p.id_repartidor, CONCAT(re.nombre, ' ', re.apellido) AS repartidor,
              (SELECT pg.estado FROM pagos pg
               WHERE pg.id_pedido = p.id_pedido
               ORDER BY pg.id_pago DESC LIMIT 1) AS estado_pago,
              (SELECT pg.metodo_pago FROM pagos pg
               WHERE pg.id_pedido = p.id_pedido
               ORDER BY pg.id_pago DESC LIMIT 1) AS metodo_pago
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
      (usuario.rol === 'pastelero' && pedido.id_pastelero === usuario.id &&
        pagoPermiteProcesar(pedido)) ||
      (usuario.rol === 'repartidor' && pedido.id_repartidor === usuario.id &&
        pagoPermiteProcesar(pedido));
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
  const {
    direccion_entrega: direccion,
    metodo_pago: metodoPago,
    referencia_pago: referenciaPago,
    items,
  } = req.body;
  if (typeof direccion !== 'string' || !direccion.trim() || direccion.trim().length > 255) {
    return res.status(400).json({ mensaje: 'La direccion de entrega es obligatoria y no puede superar 255 caracteres' });
  }
  if (!METODOS_PAGO.includes(metodoPago)) {
    return res.status(400).json({ mensaje: 'Metodo de pago no valido' });
  }
  if (referenciaPago != null &&
      (typeof referenciaPago !== 'string' || referenciaPago.trim().length > 120)) {
    return res.status(400).json({ mensaje: 'La referencia de pago no puede superar 120 caracteres' });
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
    if (obtenerPrecioTopping(item.topping) === null) {
      return res.status(400).json({ mensaje: 'El topping seleccionado no es válido' });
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

      const precioToppingCentavos = obtenerPrecioTopping(item.topping) * 100;
      const precioCentavos = Math.round(Number(producto.precio) * 100) + precioToppingCentavos;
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
      `INSERT INTO pagos (id_pedido, metodo_pago, referencia_pago, monto, estado)
       VALUES (?, ?, ?, ?, 'pendiente')`,
      [pedido.insertId, metodoPago, referenciaPago?.trim() || null, total]
    );
    if (metodoPago === 'efectivo') {
      await asignarPersonalDisponible(conexion, pedido.insertId);
    }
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
  const conexion = await pool.getConnection();
  let transaccionIniciada = false;

  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [pedidos] = await conexion.query(
      `SELECT estado FROM pedidos WHERE id_pedido = ? AND ${columnaAsignacion} = ? FOR UPDATE`,
      [id, idUsuario]
    );
    if (pedidos.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'Pedido no encontrado o no asignado a tu cuenta' });
    }

    const estadoActual = pedidos[0].estado;
    const [pagos] = await conexion.query(
      `SELECT id_pago, metodo_pago, estado
       FROM pagos WHERE id_pedido = ?
       ORDER BY id_pago DESC LIMIT 1 FOR UPDATE`,
      [id]
    );
    if (pagos.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'El pedido no tiene un pago registrado' });
    }
    const pago = {
      metodo_pago: pagos[0].metodo_pago,
      estado_pago: pagos[0].estado,
    };

    if (estado === estadoActual) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.json({ mensaje: 'El pedido ya tiene ese estado' });
    }
    if (transiciones[estadoActual] !== estado) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(400).json({ mensaje: 'No puedes cambiar el pedido a ese estado' });
    }
    if (!pagoPermiteProcesar(pago)) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'El pago debe estar aprobado antes de avanzar este pedido' });
    }

    const [resultado] = await conexion.query(
      'UPDATE pedidos SET estado = ? WHERE id_pedido = ? AND estado = ?',
      [estado, id, estadoActual]
    );
    if (resultado.affectedRows === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'El pedido cambió mientras lo actualizabas. Vuelve a cargarlo.' });
    }

    if (rol === 'repartidor' && estado === 'entregado' && pago.metodo_pago === 'efectivo') {
      await conexion.query(
        `UPDATE pagos SET estado = 'aprobado', fecha_pago = CURRENT_TIMESTAMP
         WHERE id_pago = ? AND estado = 'pendiente'`,
        [pagos[0].id_pago]
      );
    }

    await conexion.commit();
    transaccionIniciada = false;
    return res.json({ mensaje: 'Estado del pedido actualizado' });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    console.error('Error actualizando estado del pedido asignado:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el pedido' });
  } finally {
    conexion.release();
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

  const conexion = await pool.getConnection();
  let transaccionIniciada = false;
  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [actual] = await conexion.query(
      'SELECT estado, id_carrito, id_pastelero, id_repartidor FROM pedidos WHERE id_pedido = ? FOR UPDATE',
      [id]
    );

    if (actual.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }
    if (ESTADOS_CERRADOS.includes(actual[0].estado)) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: `El pedido ya esta ${actual[0].estado} y no se puede modificar` });
    }

    const [pagos] = await conexion.query(
      `SELECT id_pago, metodo_pago, estado
       FROM pagos WHERE id_pedido = ?
       ORDER BY id_pago DESC LIMIT 1 FOR UPDATE`,
      [id]
    );

    if (estado === 'cancelado') {
      if (actual[0].estado !== 'pendiente' ||
          pagos.length === 0 ||
          pagos[0].estado !== 'pendiente') {
        await conexion.rollback();
        transaccionIniciada = false;
        return res.status(409).json({
          mensaje: 'Solo se pueden cancelar pedidos pendientes cuyo pago siga pendiente',
        });
      }

      await archivarPedidoPendiente(
        conexion,
        id,
        actual[0].id_carrito,
        pagos[0].id_pago
      );
      await conexion.commit();
      transaccionIniciada = false;
      return res.json({ mensaje: 'Pedido cancelado y existencias restauradas' });
    }

    const pago = pagos.length
      ? { metodo_pago: pagos[0].metodo_pago, estado_pago: pagos[0].estado }
      : { metodo_pago: null, estado_pago: null };
    const requierePagoAprobado =
      idPastelero !== null ||
      idRepartidor !== null ||
      ['en_preparacion', 'listo', 'enviado', 'entregado'].includes(estado);
    if (requierePagoAprobado && !pagoPermiteProcesar(pago)) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({
        mensaje: 'Confirma el pago antes de asignar personal o iniciar la preparación',
      });
    }

    const errorPastelero = await personalInvalido(
      idPastelero,
      'pastelero',
      actual[0].id_pastelero,
      'pastelero'
    );
    if (errorPastelero) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(400).json({ mensaje: errorPastelero });
    }

    const errorRepartidor = await personalInvalido(
      idRepartidor,
      'repartidor',
      actual[0].id_repartidor,
      'repartidor'
    );
    if (errorRepartidor) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(400).json({ mensaje: errorRepartidor });
    }

    await conexion.query(
      'UPDATE pedidos SET estado = ?, id_pastelero = ?, id_repartidor = ? WHERE id_pedido = ?',
      [estado, idPastelero, idRepartidor, id]
    );
    await conexion.commit();
    transaccionIniciada = false;
    return res.json({ mensaje: 'Pedido actualizado' });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    console.error('Error actualizando pedido:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el pedido' });
  } finally {
    conexion.release();
  }
}

// POST /api/pedidos/:id/cancelar: el cliente puede archivar un pedido aun no iniciado
async function cancelar(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador del pedido no es valido' });
  }

  const conexion = await pool.getConnection();
  let transaccionIniciada = false;
  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [pedidos] = await conexion.query(
      `SELECT id_carrito, estado
       FROM pedidos
       WHERE id_pedido = ? AND id_usuario = ?
       FOR UPDATE`,
      [id, req.usuario.id]
    );
    if (pedidos.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }
    if (pedidos[0].estado !== 'pendiente') {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'Solo puedes cancelar un pedido que aún no ha iniciado' });
    }

    const [pagos] = await conexion.query(
      `SELECT id_pago, estado
       FROM pagos
       WHERE id_pedido = ?
       ORDER BY id_pago DESC
       LIMIT 1
       FOR UPDATE`,
      [id]
    );
    if (pagos.length === 0 || pagos[0].estado !== 'pendiente') {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({
        mensaje: 'No puedes cancelar un pedido cuyo pago ya fue confirmado o rechazado',
      });
    }

    await archivarPedidoPendiente(
      conexion,
      id,
      pedidos[0].id_carrito,
      pagos[0].id_pago
    );

    await conexion.commit();
    transaccionIniciada = false;
    return res.json({ mensaje: 'Pedido cancelado y existencias restauradas' });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    console.error('Error cancelando pedido del cliente:', error);
    return res.status(500).json({ mensaje: 'No se pudo cancelar el pedido' });
  } finally {
    conexion.release();
  }
}

// PATCH /api/pedidos/:id/pago: confirma una transferencia o rechaza y cancela el pedido
async function actualizarPago(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body;
  if (!['aprobado', 'rechazado'].includes(estado)) {
    return res.status(400).json({ mensaje: 'El estado del pago debe ser aprobado o rechazado' });
  }

  const conexion = await pool.getConnection();
  let transaccionIniciada = false;
  let asignacionAutomatica = null;
  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [pedidos] = await conexion.query(
      `SELECT id_pedido, id_carrito, id_pastelero, id_repartidor, estado
       FROM pedidos WHERE id_pedido = ? FOR UPDATE`,
      [id]
    );
    if (pedidos.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    const pedido = pedidos[0];
    const [pagos] = await conexion.query(
      `SELECT id_pago, metodo_pago, estado
       FROM pagos WHERE id_pedido = ?
       ORDER BY id_pago DESC LIMIT 1 FOR UPDATE`,
      [id]
    );
    if (pagos.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'El pedido no tiene un pago registrado' });
    }

    const pago = pagos[0];
    if (pago.metodo_pago === 'efectivo') {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'El pago en efectivo se confirma al entregar el pedido' });
    }
    if (pago.estado !== 'pendiente') {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: `El pago ya está ${pago.estado}` });
    }
    if (estado === 'aprobado' && pedido.estado === 'cancelado') {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({ mensaje: 'No se puede aprobar el pago de un pedido cancelado' });
    }
    if (estado === 'rechazado' &&
        (pedido.estado !== 'pendiente' || pedido.id_pastelero || pedido.id_repartidor)) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(409).json({
        mensaje: 'No se puede rechazar el pago después de asignar personal o iniciar el pedido',
      });
    }

    if (estado === 'aprobado') {
      await conexion.query(
        `UPDATE pagos SET estado = 'aprobado', fecha_pago = CURRENT_TIMESTAMP
         WHERE id_pago = ? AND estado = 'pendiente'`,
        [pago.id_pago]
      );
      asignacionAutomatica = await asignarPersonalDisponible(conexion, id);
    } else {
      await conexion.query(
        `UPDATE pagos SET estado = 'rechazado', fecha_pago = NULL
         WHERE id_pago = ? AND estado = 'pendiente'`,
        [pago.id_pago]
      );
    }

    if (estado === 'rechazado') {
      await conexion.query(
        "UPDATE pedidos SET estado = 'cancelado' WHERE id_pedido = ? AND estado = 'pendiente'",
        [id]
      );
      await restaurarInventarioPedido(conexion, pedido.id_carrito);
    }

    await conexion.commit();
    transaccionIniciada = false;
    return res.json({
      mensaje: estado === 'aprobado'
        ? asignacionAutomatica?.id_pastelero && asignacionAutomatica?.id_repartidor
          ? 'Pago aprobado y personal disponible asignado'
          : 'Pago aprobado; revisa las asignaciones pendientes en administración'
        : 'Pago rechazado; pedido cancelado y existencias restauradas',
      asignacion: estado === 'aprobado' ? asignacionAutomatica : undefined,
    });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    console.error('Error actualizando pago:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el pago' });
  } finally {
    conexion.release();
  }
}

module.exports = { listar, obtener, crear, actualizar, cancelar, actualizarPago, cambiarEstadoAsignado };