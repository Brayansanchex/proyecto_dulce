import axiosClient from './axiosClient';

export async function listarPqrs() {
  const respuesta = await axiosClient.get('/pqrs');
  return respuesta.data;
}

export async function crearPqrs(datos) {
  const respuesta = await axiosClient.post('/pqrs', datos);
  return respuesta.data;
}

export async function actualizarPqrs(id, datos) {
  const respuesta = await axiosClient.put(`/pqrs/${id}`, datos);
  return respuesta.data;
}

export async function eliminarPqrs(id) {
  const respuesta = await axiosClient.delete(`/pqrs/${id}`);
  return respuesta.data;
}

export async function responderPqrs(id, datos) {
  const respuesta = await axiosClient.patch(`/pqrs/${id}/respuesta`, datos);
  return respuesta.data;
}
