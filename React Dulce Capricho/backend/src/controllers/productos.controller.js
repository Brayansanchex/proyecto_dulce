const pool = require('../config/db');
const { toppingsCatalogo } = require('../data/catalogoNormalizado');

// Valores permitidos segun el ENUM de la tabla productos
const ESTADOS = ['disponible', 'agotado', 'inactivo'];

function validarProducto(body) {
  const { nombre_producto, id_categoria, precio, stock, estado, imagen } = body;

  if (!nombre_producto || !String(nombre_producto).trim()) {
    return 'El nombre del producto es obligatorio';
  }
  if (String(nombre_producto).trim().length > 120) {
    return 'El nombre no puede pasar de 120 caracteres';
  }
  if (!id_categoria) {
    return 'Debes elegir una categoria';
  }
  if (precio === undefined || precio === '' || Number.isNaN(Number(precio)) || Number(precio) < 0) {
    return 'El precio debe ser un numero mayor o igual a 0';
  }
  const stockNumero = Number(stock ?? 0);
  if (!Number.isInteger(stockNumero) || stockNumero < 0) {
    return 'El stock debe ser un numero entero mayor o igual a 0';
  }
  if (imagen && String(imagen).length > 255) {
    return 'La imagen no puede pasar de 255 caracteres';
  }
  if (estado && !ESTADOS.includes(estado)) {
    return 'Estado no valido';
  }
  return null;
}

// GET /api/productos: todos con el nombre de su categoria
async function listar(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT p.id_producto, p.id_categoria, c.nombre_categoria,
              p.nombre_producto, p.descripcion, p.precio, p.stock,
              p.imagen, p.estado, p.fecha_registro
       FROM productos p
       JOIN categorias c ON c.id_categoria = p.id_categoria
       ORDER BY p.id_producto DESC`
    );

    // mysql2 devuelve el DECIMAL como texto; lo pasamos a numero
    return res.json(filas.map((p) => ({ ...p, precio: Number(p.precio) })));
  } catch (error) {
    console.error('Error listando productos:', error);
    return res.status(500).json({ mensaje: 'error del servidor al listar productos' });
  }
}

// GET /api/productos/catalogo: productos que los clientes pueden comprar
async function listarCatalogo(req, res) {
  try {
    const [filas] = await pool.query(
      `SELECT p.id_producto, p.id_categoria, c.nombre_categoria,
              p.nombre_producto, p.descripcion, p.precio, p.stock, p.imagen
       FROM productos p
       JOIN categorias c ON c.id_categoria = p.id_categoria
       WHERE p.estado = 'disponible' AND p.stock > 0 AND c.estado = 'activa'
       ORDER BY p.nombre_producto`
    );

    return res.json(filas.map((p) => ({ ...p, precio: Number(p.precio) })));
  } catch (error) {
    console.error('Error listando el catalogo:', error);
    return res.status(500).json({ mensaje: 'error del servidor al listar el catalogo' });
  }
}

function listarToppings(req, res) {
  return res.json(toppingsCatalogo);
}

// POST /api/productos
async function crear(req, res) {
  const errorValidacion = validarProducto(req.body);
  if (errorValidacion) return res.status(400).json({ mensaje: errorValidacion });

  const { id_categoria, nombre_producto, descripcion, precio, stock, imagen, estado } = req.body;

  try {
    const [resultado] = await pool.query(
      `INSERT INTO productos
        (id_categoria, nombre_producto, descripcion, precio, stock, imagen, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id_categoria,
        String(nombre_producto).trim(),
        descripcion || null,
        Number(precio),
        Number(stock ?? 0),
        imagen || null,
        estado || 'disponible',
      ]
    );
    return res.status(201).json({ mensaje: 'Producto creado', id_producto: resultado.insertId });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensaje: 'La categoria elegida no existe' });
    }
    console.error('Error creando producto:', error);
    return res.status(500).json({ mensaje: 'error del servidor al crear el producto' });
  }
}

// PUT /api/productos/:id
async function actualizar(req, res) {
  const errorValidacion = validarProducto(req.body);
  if (errorValidacion) return res.status(400).json({ mensaje: errorValidacion });

  const { id_categoria, nombre_producto, descripcion, precio, stock, imagen, estado } = req.body;

  try {
    const [resultado] = await pool.query(
      `UPDATE productos
       SET id_categoria = ?, nombre_producto = ?, descripcion = ?,
           precio = ?, stock = ?, imagen = ?, estado = ?
       WHERE id_producto = ?`,
      [
        id_categoria,
        String(nombre_producto).trim(),
        descripcion || null,
        Number(precio),
        Number(stock ?? 0),
        imagen || null,
        estado || 'disponible',
        req.params.id,
      ]
    );

    if (resultado.affectedRows === 0) {
      const [existente] = await pool.query(
        'SELECT id_producto FROM productos WHERE id_producto = ?',
        [req.params.id]
      );
      if (!existente.length) return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    return res.json({ mensaje: 'Producto actualizado' });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensaje: 'La categoria elegida no existe' });
    }
    console.error('Error actualizando producto:', error);
    return res.status(500).json({ mensaje: 'error del servidor al actualizar el producto' });
  }
}

// PATCH /api/productos/:id/estado (no se borra: puede estar en carritos o pedidos)
async function cambiarEstado(req, res) {
  const { estado } = req.body;

  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ mensaje: 'Estado no valido' });
  }

  try {
    const [resultado] = await pool.query(
      'UPDATE productos SET estado = ? WHERE id_producto = ?',
      [estado, req.params.id]
    );

    if (resultado.affectedRows === 0) {
      const [existente] = await pool.query(
        'SELECT id_producto FROM productos WHERE id_producto = ?',
        [req.params.id]
      );
      if (!existente.length) return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    return res.json({ mensaje: `Producto marcado como ${estado}` });
  } catch (error) {
    console.error('Error cambiando estado:', error);
    return res.status(500).json({ mensaje: 'error del servidor al cambiar el estado' });
  }
}

// DELETE /api/productos/:id: borra si no hay historial; de lo contrario lo archiva
async function eliminar(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ mensaje: 'El identificador del producto no es valido' });
  }

  const conexion = await pool.getConnection();
  let transaccionIniciada = false;
  try {
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [productos] = await conexion.query(
      'SELECT id_producto FROM productos WHERE id_producto = ? FOR UPDATE',
      [id]
    );
    if (!productos.length) {
      await conexion.rollback();
      transaccionIniciada = false;
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const [referencias] = await conexion.query(
      'SELECT id_detalle_carrito FROM detalle_carrito WHERE id_producto = ? LIMIT 1 FOR UPDATE',
      [id]
    );
    if (referencias.length) {
      await conexion.query(
        "UPDATE productos SET estado = 'inactivo' WHERE id_producto = ?",
        [id]
      );
      await conexion.commit();
      transaccionIniciada = false;
      return res.json({
        mensaje: 'El producto tiene historial de pedidos y se desactivo para conservarlo',
        archivado: true,
      });
    }

    await conexion.query('DELETE FROM productos WHERE id_producto = ?', [id]);
    await conexion.commit();
    transaccionIniciada = false;
    return res.json({ mensaje: 'Producto eliminado', archivado: false });
  } catch (error) {
    if (transaccionIniciada) await conexion.rollback();
    console.error('Error eliminando producto:', error);
    return res.status(500).json({ mensaje: 'No se pudo eliminar el producto' });
  } finally {
    conexion.release();
  }
}

module.exports = { listar, listarCatalogo, listarToppings, crear, actualizar, cambiarEstado, eliminar };