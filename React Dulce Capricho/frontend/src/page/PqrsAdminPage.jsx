import { useEffect, useMemo, useState } from 'react';
import { listarPqrs, responderPqrs } from '../api/pqrsService';

const ESTADOS = [
  ['pendiente', 'Pendiente'],
  ['en_revision', 'En revisión'],
  ['respondida', 'Respondida'],
  ['cerrada', 'Cerrada'],
];

const ETIQUETAS_TIPO = {
  peticion: 'Petición',
  queja: 'Queja',
  reclamo: 'Reclamo',
  sugerencia: 'Sugerencia',
};

const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  respondida: 'Respondida',
  cerrada: 'Cerrada',
  eliminada: 'Archivada por el cliente',
};

function fechaPqrs(valor) {
  return valor
    ? new Date(valor).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : '-';
}

export default function PqrsAdminPage() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [seleccionada, setSeleccionada] = useState(null);
  const [estado, setEstado] = useState('pendiente');
  const [respuesta, setRespuesta] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  async function cargarSolicitudes(mostrarConfirmacion = false) {
    if (mostrarConfirmacion) {
      setActualizando(true);
      setExito('');
    }

    try {
      setError('');
      setSolicitudes(await listarPqrs());
      if (mostrarConfirmacion) setExito('La bandeja de PQRS se actualizó correctamente.');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar las PQRS');
      if (mostrarConfirmacion) setExito('');
    } finally {
      setCargando(false);
      if (mostrarConfirmacion) setActualizando(false);
    }
  }

  useEffect(() => {
    cargarSolicitudes();
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === 'visible') cargarSolicitudes();
    }, 30000);
    return () => window.clearInterval(intervalo);
  }, []);

  function abrirDetalle(solicitud) {
    setSeleccionada(solicitud);
    setEstado(solicitud.estado === 'eliminada' ? 'cerrada' : solicitud.estado);
    setRespuesta(solicitud.respuesta || '');
    setError('');
    setExito('');
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (!seleccionada || seleccionada.estado === 'eliminada') return;
    setError('');
    setGuardando(true);
    try {
      await responderPqrs(seleccionada.id_pqrs, { estado, respuesta });
      setExito(`La solicitud #${seleccionada.id_pqrs} fue actualizada.`);
      setSeleccionada(null);
      await cargarSolicitudes();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo actualizar la solicitud');
    } finally {
      setGuardando(false);
    }
  }

  const conteo = useMemo(
    () => ESTADOS.reduce((total, [valor]) => ({
      ...total,
      [valor]: solicitudes.filter((solicitud) => solicitud.estado === valor).length,
    }), { todas: solicitudes.length }),
    [solicitudes]
  );

  const filtradas = solicitudes.filter((solicitud) => {
    const texto = busqueda.trim().toLocaleLowerCase('es-CO');
    return (filtroEstado === 'todas' || solicitud.estado === filtroEstado) &&
      (!texto ||
        String(solicitud.id_pqrs).includes(texto) ||
        solicitud.cliente.toLocaleLowerCase('es-CO').includes(texto) ||
        solicitud.correo_cliente.toLocaleLowerCase('es-CO').includes(texto) ||
        solicitud.asunto.toLocaleLowerCase('es-CO').includes(texto));
  });

  return (
    <section className="dashboard-page">
      <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-3">
        <div>
          <h3 className="mb-1">PQRS</h3>
          <p className="text-muted mb-0">Revisa y responde las solicitudes de tus clientes. La bandeja se actualiza automáticamente.</p>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={() => cargarSolicitudes(true)}
          disabled={cargando || actualizando}
        >
          <i className={`bi ${actualizando ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-1`}></i>
          {actualizando ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {exito && <div className="alert alert-success" role="status">{exito}</div>}

      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          className={`btn btn-sm rounded-pill ${filtroEstado === 'todas' ? 'btn-primary' : 'btn-outline-primary'}`}
          onClick={() => setFiltroEstado('todas')}
        >
          Todas ({conteo.todas})
        </button>
        {ESTADOS.map(([valor, texto]) => (
          <button
            type="button"
            key={valor}
            className={`btn btn-sm rounded-pill ${filtroEstado === valor ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setFiltroEstado(valor)}
          >
            {texto} ({conteo[valor]})
          </button>
        ))}
      </div>

      <input
        type="search"
        className="form-control mb-3"
        placeholder="Buscar por número, cliente, correo o asunto..."
        value={busqueda}
        onChange={(evento) => setBusqueda(evento.target.value)}
      />

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Solicitud</th>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Pedido</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th className="text-end">Acción</th>
              </tr>
            </thead>
            <tbody>
              {cargando && <tr><td colSpan="7" className="text-center py-4">Cargando PQRS...</td></tr>}
              {!cargando && filtradas.length === 0 && (
                <tr><td colSpan="7" className="text-center py-4 text-muted">No hay solicitudes para mostrar.</td></tr>
              )}
              {filtradas.map((solicitud) => (
                <tr key={solicitud.id_pqrs}>
                  <td>
                    <strong>#{solicitud.id_pqrs} · {solicitud.asunto}</strong>
                    <div className="small text-muted text-truncate" style={{ maxWidth: 280 }}>{solicitud.descripcion}</div>
                  </td>
                  <td>
                    {solicitud.cliente}
                    <div className="small text-muted">{solicitud.correo_cliente}</div>
                  </td>
                  <td className="text-capitalize">{ETIQUETAS_TIPO[solicitud.tipo] || solicitud.tipo}</td>
                  <td>{solicitud.id_pedido ? `#${solicitud.id_pedido}` : '—'}</td>
                  <td>
                    <span className={`badge ${solicitud.estado === 'respondida' ? 'bg-success' : solicitud.estado === 'cerrada' || solicitud.estado === 'eliminada' ? 'bg-secondary' : solicitud.estado === 'en_revision' ? 'bg-info text-dark' : 'bg-warning text-dark'}`}>
                      {ETIQUETAS_ESTADO[solicitud.estado] || solicitud.estado}
                    </span>
                  </td>
                  <td>{fechaPqrs(solicitud.fecha_actualizacion)}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => abrirDetalle(solicitud)}
                      title={solicitud.estado === 'eliminada' ? 'Ver solicitud archivada' : 'Revisar y responder'}
                    >
                      <i className={`bi ${solicitud.estado === 'eliminada' ? 'bi-eye' : 'bi-chat-left-text'}`}></i>
                      <span className="visually-hidden">Revisar solicitud {solicitud.id_pqrs}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {seleccionada && (
        <div
          className="modal d-block dashboard-modal"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) setSeleccionada(null);
          }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content shadow">
              <form onSubmit={guardar}>
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title">Solicitud #{seleccionada.id_pqrs}: {seleccionada.asunto}</h5>
                    <small className="text-muted">{seleccionada.cliente} · {seleccionada.correo_cliente}</small>
                  </div>
                  <button type="button" className="btn-close" onClick={() => setSeleccionada(null)} aria-label="Cerrar"></button>
                </div>
                <div className="modal-body">
                  <div className="d-flex flex-wrap gap-3 small text-muted mb-3">
                    <span>{ETIQUETAS_TIPO[seleccionada.tipo]}</span>
                    <span>Pedido: {seleccionada.id_pedido ? `#${seleccionada.id_pedido}` : 'No relacionado'}</span>
                    <span>Creada: {fechaPqrs(seleccionada.fecha_creacion)}</span>
                    {seleccionada.estado_pedido && <span>Estado del pedido: {seleccionada.estado_pedido}</span>}
                  </div>
                  <div className="p-3 bg-light rounded mb-3" style={{ whiteSpace: 'pre-wrap' }}>
                    {seleccionada.descripcion}
                  </div>
                  {seleccionada.estado === 'eliminada' ? (
                    <div className="alert alert-secondary mb-0">
                      El cliente archivó esta solicitud. Se conserva solo para historial y auditoría.
                    </div>
                  ) : (
                    <>
                      <label className="form-label" htmlFor="pqrs-estado">Estado</label>
                      <select id="pqrs-estado" className="form-select mb-3" value={estado} onChange={(evento) => setEstado(evento.target.value)}>
                        {ESTADOS.map(([valor, texto]) => <option value={valor} key={valor}>{texto}</option>)}
                      </select>
                      <label className="form-label" htmlFor="pqrs-respuesta">Respuesta para el cliente</label>
                      <textarea
                        id="pqrs-respuesta"
                        className="form-control"
                        rows="5"
                        maxLength="5000"
                        value={respuesta}
                        onChange={(evento) => setRespuesta(evento.target.value)}
                        placeholder="Escribe una respuesta clara y amable..."
                      ></textarea>
                    </>
                  )}
                  {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setSeleccionada(null)}>Cerrar</button>
                  {seleccionada.estado !== 'eliminada' && (
                    <button type="submit" className="btn btn-primary" disabled={guardando}>
                      {guardando ? 'Guardando...' : 'Guardar respuesta'}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
