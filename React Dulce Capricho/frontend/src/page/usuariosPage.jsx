import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  cambiarEstadoUsuario,
} from '../api/usuariosService';

const ROLES = [
  { valor: 'admin', texto: 'Administrador', clase: 'bg-danger' },
  { valor: 'cliente', texto: 'Cliente', clase: 'bg-primary' },
  { valor: 'pastelero', texto: 'Pastelero', clase: 'bg-warning text-dark' },
  { valor: 'repartidor', texto: 'Repartidor', clase: 'bg-info text-dark' },
];

const TIPOS_DOCUMENTO = ['CC', 'CE', 'TI', 'Pasaporte', 'NIT'];

const formularioVacio = {
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  rol: 'cliente',
  estado: 'activo',
  tipo_documento: '',
  numero_documento: '',
  telefono: '',
  ciudad: '',
  direccion: '',
};

// Busca el texto y el color del rol
function infoRol(valor) {
  return ROLES.find((r) => r.valor === valor) || ROLES[1];
}

export default function UsuariosPage() {
  const { usuario: yo } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState('');

  // El admin conectado no puede desactivarse ni cambiarse el rol
  const editandoYo = editandoId !== null && editandoId === yo?.id;

  async function cargarDatos() {
    try {
      setError('');
      setUsuarios(await listarUsuarios());
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar los usuarios');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function abrirNuevo() {
    setEditandoId(null);
    setFormulario(formularioVacio);
    setErrorFormulario('');
    setModalAbierto(true);
  }

  function abrirEditar(u) {
    setEditandoId(u.id_usuario);
    setFormulario({
      nombre: u.nombre,
      apellido: u.apellido,
      correo: u.correo,
      password: '',
      rol: u.rol,
      estado: u.estado,
      tipo_documento: u.tipo_documento || '',
      numero_documento: u.numero_documento || '',
      telefono: u.telefono || '',
      ciudad: u.ciudad || '',
      direccion: u.direccion || '',
    });
    setErrorFormulario('');
    setModalAbierto(true);
  }

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    setErrorFormulario('');
    setGuardando(true);

    try {
      if (editandoId) {
        await actualizarUsuario(editandoId, formulario);
      } else {
        await crearUsuario(formulario);
      }
      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      setErrorFormulario(err.response?.data?.mensaje || 'No se pudo guardar el usuario');
    } finally {
      setGuardando(false);
    }
  }

  // Activa o desactiva un usuario (no se borra de la base de datos)
  async function cambiarEstado(u) {
    const nuevoEstado = u.estado === 'activo' ? 'inactivo' : 'activo';
    const confirmar = window.confirm(
      `¿Marcar a ${u.nombre} ${u.apellido} como ${nuevoEstado}?`
    );
    if (!confirmar) return;

    try {
      await cambiarEstadoUsuario(u.id_usuario, nuevoEstado);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cambiar el estado');
    }
  }

  // Filtros: texto (nombre, correo, documento) y rol
  const texto = busqueda.toLowerCase();
  const usuariosFiltrados = usuarios.filter((u) => {
    const coincideTexto =
      `${u.nombre} ${u.apellido}`.toLowerCase().includes(texto) ||
      u.correo.toLowerCase().includes(texto) ||
      (u.numero_documento || '').toLowerCase().includes(texto);
    return coincideTexto && (filtroRol === 'todos' || u.rol === filtroRol);
  });

  return (
    <section className="dashboard-page">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="mb-0">Usuarios</h3>
        <button className="btn btn-primary" onClick={abrirNuevo}>
          <i className="bi bi-plus-lg me-1"></i>Nuevo usuario
        </button>
      </div>

      <div className="d-flex gap-3 mb-3 flex-wrap">
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: 420 }}
          placeholder="Buscar por nombre, correo o documento..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select
          className="form-select"
          style={{ maxWidth: 220 }}
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
        >
          <option value="todos">Todos los roles</option>
          {ROLES.map((r) => (
            <option key={r.valor} value={r.valor}>{r.texto}</option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Documento</th>
                <th>Teléfono</th>
                <th>Ciudad</th>
                <th>Estado</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="7" className="text-center py-4">Cargando...</td>
                </tr>
              )}

              {!cargando && usuariosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-4 text-muted">
                    No hay usuarios para mostrar
                  </td>
                </tr>
              )}

              {usuariosFiltrados.map((u) => (
                <tr key={u.id_usuario}>
                  <td>
                    <strong>{u.nombre} {u.apellido}</strong>
                    {u.id_usuario === yo?.id && (
                      <span className="badge bg-light text-dark ms-2">Tú</span>
                    )}
                    <div className="small text-muted">{u.correo}</div>
                  </td>
                  <td>
                    <span className={`badge ${infoRol(u.rol).clase}`}>{infoRol(u.rol).texto}</span>
                  </td>
                  <td>
                    {u.numero_documento ? `${u.tipo_documento || ''} ${u.numero_documento}` : '-'}
                  </td>
                  <td>{u.telefono || '-'}</td>
                  <td>{u.ciudad || '-'}</td>
                  <td>
                    <span className={`badge text-capitalize ${u.estado === 'activo' ? 'bg-success' : 'bg-secondary'}`}>
                      {u.estado}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-outline-primary btn-sm me-1"
                      onClick={() => abrirEditar(u)}
                      title="Editar"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className={`btn btn-sm ${u.estado === 'activo' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                      onClick={() => cambiarEstado(u)}
                      disabled={u.id_usuario === yo?.id}
                      title={
                        u.id_usuario === yo?.id
                          ? 'No puedes desactivar tu propio usuario'
                          : u.estado === 'activo' ? 'Desactivar' : 'Activar'
                      }
                    >
                      <i className={`bi ${u.estado === 'activo' ? 'bi-person-slash' : 'bi-person-check'}`}></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ventana con el formulario de crear / editar */}
      {modalAbierto && (
        <>
          <div className="modal d-block" tabIndex="-1">
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <form onSubmit={guardar}>
                  <div className="modal-header">
                    <h5 className="modal-title">
                      {editandoId ? 'Editar usuario' : 'Nuevo usuario'}
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setModalAbierto(false)}></button>
                  </div>

                  <div className="modal-body">
                    {errorFormulario && (
                      <div className="alert alert-danger py-2">{errorFormulario}</div>
                    )}

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">Nombre *</label>
                        <input
                          name="nombre"
                          className="form-control"
                          maxLength="100"
                          value={formulario.nombre}
                          onChange={manejarCambio}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Apellido *</label>
                        <input
                          name="apellido"
                          className="form-control"
                          maxLength="100"
                          value={formulario.apellido}
                          onChange={manejarCambio}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Correo *</label>
                        <input
                          name="correo"
                          type="email"
                          className="form-control"
                          maxLength="150"
                          value={formulario.correo}
                          onChange={manejarCambio}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          {editandoId ? 'Nueva contraseña' : 'Contraseña *'}
                        </label>
                        <input
                          name="password"
                          type="password"
                          className="form-control"
                          minLength="8"
                          autoComplete="new-password"
                          placeholder={editandoId ? 'Déjala vacía para no cambiarla' : 'Mínimo 8 caracteres'}
                          value={formulario.password}
                          onChange={manejarCambio}
                          required={!editandoId}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Rol *</label>
                        <select
                          name="rol"
                          className="form-select"
                          value={formulario.rol}
                          onChange={manejarCambio}
                          disabled={editandoYo}
                        >
                          {ROLES.map((r) => (
                            <option key={r.valor} value={r.valor}>{r.texto}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Estado</label>
                        <select
                          name="estado"
                          className="form-select"
                          value={formulario.estado}
                          onChange={manejarCambio}
                          disabled={editandoYo}
                        >
                          <option value="activo">Activo</option>
                          <option value="inactivo">Inactivo</option>
                        </select>
                      </div>

                      {editandoYo && (
                        <div className="col-12">
                          <small className="text-muted">
                            Estás editando tu propio usuario: el rol y el estado no se pueden cambiar.
                          </small>
                        </div>
                      )}

                      <div className="col-md-4">
                        <label className="form-label">Tipo de documento</label>
                        <select
                          name="tipo_documento"
                          className="form-select"
                          value={formulario.tipo_documento}
                          onChange={manejarCambio}
                        >
                          <option value="">Sin documento</option>
                          {TIPOS_DOCUMENTO.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">Número de documento</label>
                        <input
                          name="numero_documento"
                          className="form-control"
                          maxLength="30"
                          value={formulario.numero_documento}
                          onChange={manejarCambio}
                        />
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">Teléfono</label>
                        <input
                          name="telefono"
                          className="form-control"
                          maxLength="20"
                          value={formulario.telefono}
                          onChange={manejarCambio}
                        />
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">Ciudad</label>
                        <input
                          name="ciudad"
                          className="form-control"
                          maxLength="100"
                          value={formulario.ciudad}
                          onChange={manejarCambio}
                        />
                      </div>

                      <div className="col-md-8">
                        <label className="form-label">Dirección</label>
                        <input
                          name="direccion"
                          className="form-control"
                          maxLength="255"
                          value={formulario.direccion}
                          onChange={manejarCambio}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setModalAbierto(false)}>
                      Cancelar
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={guardando}>
                      {guardando ? 'Guardando...' : 'Guardar'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show"></div>
        </>
      )}
    </section>
  );
}