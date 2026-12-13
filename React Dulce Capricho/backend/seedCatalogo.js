require('dotenv').config();
const pool = require('./src/config/db');
const { categoriasCatalogo, productosCatalogo } = require('./src/data/catalogoNormalizado');

const STOCK_INICIAL = 10;

async function cargarCatalogo() {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    const idCategorias = new Map();
    for (const categoria of categoriasCatalogo) {
      const [existentes] = await conexion.query(
        'SELECT id_categoria FROM categorias WHERE nombre_categoria = ? LIMIT 1',
        [categoria.nombre]
      );
      if (existentes.length > 0) {
        idCategorias.set(categoria.nombre, existentes[0].id_categoria);
        await conexion.query(
          'UPDATE categorias SET descripcion = ? WHERE id_categoria = ?',
          [categoria.descripcion, existentes[0].id_categoria]
        );
      } else {
        const [resultado] = await conexion.query(
          'INSERT INTO categorias (nombre_categoria, descripcion, estado) VALUES (?, ?, ?)',
          [categoria.nombre, categoria.descripcion, 'activa']
        );
        idCategorias.set(categoria.nombre, resultado.insertId);
      }
    }

    let creados = 0;
    let actualizados = 0;
    for (const producto of productosCatalogo) {
      const idCategoria = idCategorias.get(producto.categoria);
      if (!idCategoria) {
        throw new Error(`No se encontró la categoría "${producto.categoria}"`);
      }
      const [existentes] = await conexion.query(
        'SELECT id_producto FROM productos WHERE nombre_producto = ? LIMIT 1',
        [producto.nombre]
      );
      if (existentes.length > 0) {
        await conexion.query(
          'UPDATE productos SET id_categoria = ?, descripcion = ?, precio = ? WHERE id_producto = ?',
          [idCategoria, producto.descripcion, producto.precio, existentes[0].id_producto]
        );
        actualizados += 1;
      } else {
        await conexion.query(
          `INSERT INTO productos
            (id_categoria, nombre_producto, descripcion, precio, stock, estado)
           VALUES (?, ?, ?, ?, ?, 'disponible')`,
          [idCategoria, producto.nombre, producto.descripcion, producto.precio, STOCK_INICIAL]
        );
        creados += 1;
      }
    }

    for (const producto of productosCatalogo.filter((item) => item.nombre.startsWith('Sodificadas '))) {
      const nombreAnterior = producto.nombre.replace('Sodificadas ', 'Sodificada ');
      const idCategoria = idCategorias.get(producto.categoria);
      await conexion.query(
        `UPDATE productos SET estado = 'inactivo'
         WHERE id_categoria = ? AND nombre_producto = ?`,
        [idCategoria, nombreAnterior]
      );
    }

    await conexion.commit();
    console.log(`Catálogo cargado: ${creados} productos nuevos, ${actualizados} productos actualizados.`);
    console.log(`${categoriasCatalogo.length} categorías disponibles; stock inicial de ${STOCK_INICIAL} unidades por producto nuevo.`);
  } catch (error) {
    await conexion.rollback();
    console.error('Error cargando el catálogo normalizado:', error);
    process.exitCode = 1;
  } finally {
    conexion.release();
    await pool.end();
  }
}

cargarCatalogo();
