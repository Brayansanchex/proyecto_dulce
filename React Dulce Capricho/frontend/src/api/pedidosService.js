import axiosClient from './axiosClient';

// GET /api/pedidos
export async function listarPedidos() {
  const respuesta = await axiosClient.get('/pedidos');
  return respuesta.data;
}

// GET /api/pedidos/:id -> { pedido, items, pagos }
export async function obtenerPedido(id) {
  const respuesta = await axiosClient.get(`/pedidos/${id}`);
  return respuesta.data;
}

// PATCH /api/pedidos/:id -> { estado, id_pastelero, id_repartidor }
export async function actualizarPedido(id, datos) {
  const respuesta = await axiosClient.patch(`/pedidos/${id}`, datos);
  return respuesta.data;
}