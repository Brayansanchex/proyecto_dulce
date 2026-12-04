import axiosClient from './axiosClient';

// GET /api/usuarios
export async function listarUsuarios() {
  const respuesta = await axiosClient.get('/usuarios');
  return respuesta.data;
}

// POST /api/usuarios
export async function crearUsuario(datos) {
  const respuesta = await axiosClient.post('/usuarios', datos);
  return respuesta.data;
}

// PUT /api/usuarios/:id
export async function actualizarUsuario(id, datos) {
  const respuesta = await axiosClient.put(`/usuarios/${id}`, datos);
  return respuesta.data;
}

// PATCH /api/usuarios/:id/estado
export async function cambiarEstadoUsuario(id, estado) {
  const respuesta = await axiosClient.patch(`/usuarios/${id}/estado`, { estado });
  return respuesta.data;
}