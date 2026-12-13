import { useEffect, useState } from 'react';
import { crearPqrs, actualizarPqrs, eliminarPqrs, listarPqrs } from '../api/pqrsService';
import { listarPedidos } from '../api/pedidosService';

const TIPOS = [
  ['peticion', 'Petición'],
  ['queja', 'Queja'],
  ['reclamo', 'Reclamo'],
  ['sugerencia', 'Sugerencia'],
];

const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  respondida: 'Respondida',
  cerrada: 'Cerrada',
  eliminada: 'Archivada',
};

const formularioVacio = { tipo: '', asunto: '', descripcion: '', id_pedido: '' };

function fechaPqrs(valor) {
  return valor
    ? new Date(valor).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Fecha no disponible';
}

export default function PqrsClientePage({ onVolver }) {
  const [pqrs, setPqrs] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [editandoId, setEditandoId] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  async function cargarDatos() {
    try {
      setError('');
      const [misPqrs, misPedidos] = await Promise.all([listarPqrs(), listarPedidos()]);
      setPqrs(misPqrs);
      setPedidos(misPedidos);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar tus solicitudes');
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
    setError('');
    setExito('');
    setModalAbierto(true);
  }

  function abrirEditar(solicitud) {
    setEditandoId(solicitud.id_pqrs);
    setFormulario({
      tipo: solicitud.tipo,
      asunto: solicitud.asunto,
      descripcion: solicitud.descripcion,
      id_pedido: solicitud.id_pedido || '',
    });
    setError('');
    setExito('');
    setModalAbierto(true);
  }

  async function guardar(evento) {
    evento.preventDefault();
    setError('');
    setGuardando(true);
    try {
      const datos = {
        ...formulario,
        id_pedido: formulario.id_pedido || null,
      };
      if (editandoId) {
        await actualizarPqrs(editandoId, datos);
        setExito('Actualizamos tu solicitud.');
      } else {
        await crearPqrs(datos);
        setExito('Recibimos tu solicitud. Te responderemos desde este apartado.');
      }
      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo guardar la solicitud');
    } finally {
      setGuardando(false);
    }
  }

  async function archivar(solicitud) {
    if (!window.confirm(`¿Archivar la ${solicitud.tipo} #${solicitud.id_pqrs}?`)) return;
    setError('');
    setExito('');
    try {
      await eliminarPqrs(solicitud.id_pqrs);
      setExito('Archivamos la solicitud; conservamos el registro para mantener el historial.');
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo archivar la solicitud');
    }
  }

  return (
    <section className="customer-orders-section customer-pqrs-section">
      <div className="customer-orders-heading">
        <div>
          <span className="eyebrow"><span></span> TE ESCUCHAMOS</span>
          <h1>Ayuda y<br /><em>PQRS.</em></h1>
          <p>Envía peticiones, quejas, reclamos o sugerencias y consulta la respuesta.</p>
        </div>
        <div className="customer-pqrs-heading-actions">
          <button type="button" className="store-secondary-button" onClick={onVolver}>
            <i className="bi bi-arrow-left"></i> Volver a la tienda
          </button>
          <button type="button" className="store-primary-button" onClick={abrirNueva}>
            <i className="bi bi-plus-lg"></i> Nueva solicitud
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {exito && <div className="alert alert-success" role="status">{exito}</div>}

      {cargando ? (
        <div className="catalog-message"><span className="store-spinner"></span>Cargando tus solicitudes...</div>
      ) : pqrs.length === 0 ? (
        <div className="customer-empty-state">
          <i className="bi bi-chat-heart"></i>
          <h3>Aún no tienes solicitudes</h3>
          <p>Cuéntanos cómo podemos ayudarte o comparte una sugerencia.</p>
          <button type="button" className="store-primary-button" onClick={abrirNueva}>Crear una PQRS</button>
        </div>
      ) : (
        <div className="customer-pqrs-grid">
          {pqrs.map((solicitud) => (
            <article className="customer-pqrs-card" key={solicitud.id_pqrs}>
              <div className="customer-pqrs-card-top">
                <div>
                  <span className="customer-order-number">SOLICITUD #{solicitud.id_pqrs}</span>
                  <h2>{solicitud.asunto}</h2>
                </div>
                <span className={`customer-pqrs-status status-${solicitud.estado}`}>
                  {ETIQUETAS_ESTADO[solicitud.estado] || solicitud.estado}
                </span>
              </div>
              <div className="customer-pqrs-meta">
                <span>{TIPOS.find(([valor]) => valor === solicitud.tipo)?.[1] || solicitud.tipo}</span>
                <span>{fechaPqrs(solicitud.fecha_creacion)}</span>
                {solicitud.id_pedido && <span>Pedido #{solicitud.id_pedido}</span>}
              </div>
              <p className="customer-pqrs-description">{solicitud.descripcion}</p>
              {solicitud.respuesta && (
                <div className="customer-pqrs-reply">
                  <strong><i className="bi bi-chat-left-text"></i> Respuesta de Dulce Capricho</strong>
                  <p>{solicitud.respuesta}</p>
                </div>
              )}
              {solicitud.estado === 'pendiente' && (
                <div className="customer-pqrs-actions">
                  <button type="button" className="store-secondary-button" onClick={() => abrirEditar(solicitud)}>
                    <i className="bi bi-pencil"></i> Editar
                  </button>
                  <button type="button" className="store-secondary-button customer-order-cancel-button" onClick={() => archivar(solicitud)}>
                    <i className="bi bi-archive"></i> Archivar
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modalAbierto && (
        <div className="customer-modal-layer">
          <button
            type="button"
            className="customer-modal-backdrop"
            onClick={() => setModalAbierto(false)}
            aria-label="Cerrar formulario"
          ></button>
          <section className="customer-pqrs-modal" role="dialog" aria-modal="true" aria-labelledby="pqrs-form-title">
            <div className="customer-drawer-heading">
              <div>
                <span className="eyebrow"><span></span> ATENCIÓN AL CLIENTE</span>
                <h2 id="pqrs-form-title">{editandoId ? 'Editar solicitud' : 'Cuéntanos'}</h2>
              </div>
              <button type="button" className="customer-drawer-close" onClick={() => setModalAbierto(false)} aria-label="Cerrar">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            {error && <div className="alert alert-danger py-2">{error}</div>}
            <form className="customer-pqrs-form" onSubmit={guardar}>
              <label>
                <span>Tipo de solicitud</span>
                <select
                  value={formulario.tipo}
                  onChange={(evento) => setFormulario((actual) => ({ ...actual, tipo: evento.target.value }))}
                  required
                >
                  <option value="">Selecciona el tipo</option>
                  {TIPOS.map(([valor, texto]) => <option value={valor} key={valor}>{texto}</option>)}
                </select>
              </label>
              <label>
                <span>Asunto</span>
                <input
                  type="text"
                  maxLength="120"
                  value={formulario.asunto}
                  onChange={(evento) => setFormulario((actual) => ({ ...actual, asunto: evento.target.value }))}
                  required
                />
              </label>
              <label>
                <span>Pedido relacionado (opcional)</span>
                <select
                  value={formulario.id_pedido}
                  onChange={(evento) => setFormulario((actual) => ({ ...actual, id_pedido: evento.target.value }))}
                >
                  <option value="">No relacionar con un pedido</option>
                  {pedidos.map((pedido) => (
                    <option value={pedido.id_pedido} key={pedido.id_pedido}>
                      Pedido #{pedido.id_pedido} · {pedido.estado}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Descripción</span>
                <textarea
                  rows="5"
                  maxLength="5000"
                  value={formulario.descripcion}
                  onChange={(evento) => setFormulario((actual) => ({ ...actual, descripcion: evento.target.value }))}
                  required
                />
              </label>
              <div className="customer-pqrs-form-footer">
                <span>{formulario.descripcion.length}/5000</span>
                <button type="submit" className="store-primary-button" disabled={guardando}>
                  {guardando ? 'Guardando...' : editandoId ? 'Guardar cambios' : 'Enviar solicitud'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
