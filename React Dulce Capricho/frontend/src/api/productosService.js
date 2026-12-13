import axiosClient from './axiosClient';

// GET /api/productos
export async function listarProductos() {
  const respuesta = await axiosClient.get('/productos');
  return respuesta.data;
}

// GET /api/productos/catalogo
export async function listarCatalogo() {
  const respuesta = await axiosClient.get('/productos/catalogo');
  return respuesta.data;
}

// GET /api/productos/toppings
export async function listarToppings() {
  const respuesta = await axiosClient.get('/productos/toppings');
  return respuesta.data;
}

// POST /api/productos
export async function crearProducto(datos) {
  const respuesta = await axiosClient.post('/productos', datos);
  return respuesta.data;
}

// PUT /api/productos/:id
export async function actualizarProducto(id, datos) {
  const respuesta = await axiosClient.put(`/productos/${id}`, datos);
  return respuesta.data;
}

// PATCH /api/productos/:id/estado
export async function cambiarEstadoProducto(id, estado) {
  const respuesta = await axiosClient.patch(`/productos/${id}/estado`, { estado });
  return respuesta.data;
}

// DELETE /api/productos/:id: borra productos nuevos o archiva los que tienen historial
export async function eliminarProducto(id) {
  const respuesta = await axiosClient.delete(`/productos/${id}`);
  return respuesta.data;
}