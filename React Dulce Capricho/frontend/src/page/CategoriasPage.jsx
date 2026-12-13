import { useEffect, useState } from 'react';
import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  cambiarEstadoCategoria,
  eliminarCategoria,
} from '../api/categoriasService';

const formularioVacio = {
  nombre_categoria: '',
  descripcion: '',
  estado: 'activa',
};

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState('');

  async function cargarDatos() {
    try {
      setError('');
      setCategorias(await listarCategorias());
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar las categorías');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function abrirNueva() {
    setEditandoId(null);
    setFormulario(formularioVacio);
    setErrorFormulario('');
    setModalAbierto(true);
  }

  function abrirEditar(categoria) {
    setEditandoId(categoria.id_categoria);
    setFormulario({
      nombre_categoria: categoria.nombre_categoria,
      descripcion: categoria.descripcion || '',
      estado: categoria.estado,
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
        await actualizarCategoria(editandoId, formulario);
      } else {
        await crearCategoria(formulario);
      }
      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      setErrorFormulario(err.response?.data?.mensaje || 'No se pudo guardar la categoría');
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(categoria) {
    const nuevoEstado = categoria.estado === 'activa' ? 'inactiva' : 'activa';
    const confirmar = window.confirm(
      `¿Marcar la categoría "${categoria.nombre_categoria}" como ${nuevoEstado}?`
    );
    if (!confirmar) return;

    try {
      await cambiarEstadoCategoria(categoria.id_categoria, nuevoEstado);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cambiar el estado');
    }
  }

  async function eliminar(categoria) {
    const confirmar = window.confirm(
      `¿Eliminar "${categoria.nombre_categoria}"? Si contiene productos, se desactivará para conservarlos.`
    );
    if (!confirmar) return;

    setError('');
    setMensaje('');
    try {
      const resultado = await eliminarCategoria(categoria.id_categoria);
      setMensaje(resultado.mensaje);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo eliminar la categoría');
    }
  }

  const texto = busqueda.toLowerCase();
  const categoriasFiltradas = categorias.filter(
    (c) =>
      c.nombre_categoria.toLowerCase().includes(texto) ||
      (c.descripcion || '').toLowerCase().includes(texto)
  );

  return (
    <section className="dashboard-page">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="mb-0">Categorías</h3>
        <button className="btn btn-primary" onClick={abrirNueva}>
          <i className="bi bi-plus-lg me-1"></i>Nueva categoría
        </button>
      </div>

      <input
        type="search"
        className="form-control mb-3"
        placeholder="Buscar por nombre o descripción..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {error && <div className="alert alert-danger">{error}</div>}
      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Categoría</th>
                <th>Descripción</th>
                <th className="text-center">Productos</th>
                <th>Estado</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="5" className="text-center py-4">Cargando...</td>
                </tr>
              )}

              {!cargando && categoriasFiltradas.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center py-4 text-muted">
                    No hay categorías para mostrar
                  </td>
                </tr>
              )}

              {categoriasFiltradas.map((c) => (
                <tr key={c.id_categoria}>
                  <td><strong>{c.nombre_categoria}</strong></td>
                  <td>{c.descripcion || '-'}</td>
                  <td className="text-center">
                    <span className="badge bg-light text-dark">{c.total_productos}</span>
                  </td>
                  <td>
                    <span className={`badge text-capitalize ${c.estado === 'activa' ? 'bg-success' : 'bg-secondary'}`}>
                      {c.estado}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-outline-primary btn-sm me-1"
                      onClick={() => abrirEditar(c)}
                      title="Editar"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className={`btn btn-sm ${c.estado === 'activa' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                      onClick={() => cambiarEstado(c)}
                      title={c.estado === 'activa' ? 'Desactivar' : 'Activar'}
                    >
                      <i className={`bi ${c.estado === 'activa' ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                    </button>
                    <button
                      className="btn btn-outline-danger btn-sm ms-1"
                      onClick={() => eliminar(c)}
                      title="Eliminar o archivar"
                      aria-label={`Eliminar o archivar ${c.nombre_categoria}`}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalAbierto && (
        <>
          <div className="modal d-block" tabIndex="-1">
            <div className="modal-dialog">
              <div className="modal-content">
                <form onSubmit={guardar}>
                  <div className="modal-header">
                    <h5 className="modal-title">
                      {editandoId ? 'Editar categoría' : 'Nueva categoría'}
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setModalAbierto(false)}></button>
                  </div>

                  <div className="modal-body">
                    {errorFormulario && (
                      <div className="alert alert-danger py-2">{errorFormulario}</div>
                    )}

                    <div className="mb-3">
                      <label className="form-label">Nombre *</label>
                      <input
                        name="nombre_categoria"
                        className="form-control"
                        maxLength="100"
                        value={formulario.nombre_categoria}
                        onChange={manejarCambio}
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Descripción</label>
                      <textarea
                        name="descripcion"
                        rows="2"
                        maxLength="255"
                        className="form-control"
                        value={formulario.descripcion}
                        onChange={manejarCambio}
                      ></textarea>
                    </div>

                    <div className="mb-1">
                      <label className="form-label">Estado</label>
                      <select
                        name="estado"
                        className="form-select"
                        value={formulario.estado}
                        onChange={manejarCambio}
                      >
                        <option value="activa">Activa</option>
                        <option value="inactiva">Inactiva</option>
                      </select>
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