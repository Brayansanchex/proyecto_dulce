import { useEffect, useState } from 'react';
import { cambiarEstadoPedido, listarPedidos, obtenerPedido } from '../api/pedidosService';

const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  listo: 'Listo para enviar',
  enviado: 'En camino',
  entregado: 'Entregado',
};

function formatoFecha(valor) {
  return valor
    ? new Date(valor).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : '-';
}

export default function PedidosAsignadosPage({ rol }) {
  const esPastelero = rol === 'pastelero';
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [guardandoId, setGuardandoId] = useState(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  async function cargarPedidos(mostrarConfirmacion = false) {
    if (mostrarConfirmacion) {
      setActualizando(true);
      setExito('');
    }

    try {
      setError('');
      setPedidos(await listarPedidos());
      if (mostrarConfirmacion) setExito('Los pedidos se actualizaron correctamente.');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar los pedidos asignados');
      if (mostrarConfirmacion) setExito('');
    } finally {
      setCargando(false);
      if (mostrarConfirmacion) setActualizando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    async function cargarIniciales() {
      try {
        const resultado = await listarPedidos();
        if (activo) setPedidos(resultado);
      } catch (err) {
        if (activo) setError(err.response?.data?.mensaje || 'No se pudieron cargar los pedidos asignados');
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarIniciales();
    return () => {
      activo = false;
    };
  }, []);

  async function avanzar(pedido) {
    const siguienteEstado = esPastelero
      ? pedido.estado === 'pendiente' ? 'en_preparacion' : 'listo'
      : pedido.estado === 'listo' ? 'enviado' : 'entregado';
    setGuardandoId(pedido.id_pedido);
    setError('');
    try {
      await cambiarEstadoPedido(pedido.id_pedido, siguienteEstado);
      await cargarPedidos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo actualizar el pedido');
    } finally {
      setGuardandoId(null);
    }
  }

  async function verDetalle(id) {
    setCargandoDetalle(true);
    setDetalle(null);
    try {
      setDetalle(await obtenerPedido(id));
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar el detalle');
    } finally {
      setCargandoDetalle(false);
    }
  }

  function accionPara(pedido) {
    if (esPastelero) {
      if (pedido.estado === 'pendiente') return ['en_preparacion', 'Iniciar preparación'];
      if (pedido.estado === 'en_preparacion') return ['listo', 'Marcar como listo'];
    } else {
      if (pedido.estado === 'listo') return ['enviado', 'Iniciar entrega'];
      if (pedido.estado === 'enviado') return ['entregado', 'Confirmar entrega'];
    }
    return null;
  }

  const estadosPorAtender = esPastelero
    ? ['pendiente', 'en_preparacion']
    : ['listo', 'enviado'];
  const estadosFinalizados = esPastelero
    ? ['listo', 'enviado', 'entregado']
    : ['entregado'];
  const pendientes = pedidos.filter((pedido) => estadosPorAtender.includes(pedido.estado));
  const finalizados = pedidos.filter((pedido) => estadosFinalizados.includes(pedido.estado));
  const textoBusqueda = busqueda.trim().toLowerCase();
  const pedidosFiltrados = pedidos.filter((pedido) => {
    const coincideFiltro = filtro === 'todos'
      || (filtro === 'pendientes' && estadosPorAtender.includes(pedido.estado))
      || (filtro === 'finalizados' && estadosFinalizados.includes(pedido.estado));
    const coincideTexto = String(pedido.id_pedido).includes(textoBusqueda)
      || pedido.cliente.toLowerCase().includes(textoBusqueda);
    return coincideFiltro && coincideTexto;
  });

  return (
    <section className="dashboard-page team-orders-page">
      <div className="dashboard-welcome work-welcome">
        <div>
          <span className="dashboard-eyebrow">
            <i className={`bi ${esPastelero ? 'bi-stars' : 'bi-geo-alt'}`}></i>
            {esPastelero ? ' EL ARTE DE PREPARAR' : ' RUTA DE ENTREGA'}
          </span>
          <h2>{esPastelero ? 'Cada pedido empieza con tus manos.' : 'Cada entrega lleva un momento feliz.'}</h2>
          <p>
            {esPastelero
              ? 'Revisa tus pedidos, prepara cada detalle y comparte su avance.'
              : 'Consulta las direcciones asignadas y mantén a cada cliente al tanto.'}
          </p>
        </div>
        <button
          className="dashboard-refresh"
          onClick={() => cargarPedidos(true)}
          disabled={cargando || actualizando}
        >
          <i className={`bi ${cargando || actualizando ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'}`}></i>
          {cargando || actualizando ? 'Actualizando...' : 'Actualizar pedidos'}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {exito && <div className="alert alert-success" role="status">{exito}</div>}

      <div className="work-metrics dashboard-metrics">
        <div className="dashboard-metric-card">
          <span className="dashboard-metric-icon rose"><i className={`bi ${esPastelero ? 'bi-clipboard2-heart' : 'bi-box-seam'}`}></i></span>
          <span className="dashboard-metric-copy"><span>Pedidos asignados</span><strong>{pedidos.length}</strong><small>En tu bandeja de trabajo</small></span>
        </div>
        <div className="dashboard-metric-card">
          <span className="dashboard-metric-icon peach"><i className="bi bi-hourglass-split"></i></span>
          <span className="dashboard-metric-copy"><span>Por atender</span><strong>{pendientes.length}</strong><small>Requieren tu atención</small></span>
        </div>
        <div className="dashboard-metric-card">
          <span className="dashboard-metric-icon sage"><i className="bi bi-check2-circle"></i></span>
          <span className="dashboard-metric-copy"><span>Completados</span><strong>{finalizados.length}</strong><small>Avances realizados</small></span>
        </div>
      </div>

      <div className="dashboard-panel work-orders-panel">
        <div className="work-orders-toolbar">
          <div className="work-order-filters" role="group" aria-label="Filtrar pedidos">
            {[
              ['todos', `Todos (${pedidos.length})`],
              ['pendientes', `Por atender (${pendientes.length})`],
              ['finalizados', `Completados (${finalizados.length})`],
            ].map(([valor, texto]) => (
              <button
                type="button"
                key={valor}
                className={`work-filter-button${filtro === valor ? ' active' : ''}`}
                onClick={() => setFiltro(valor)}
              >
                {texto}
              </button>
            ))}
          </div>
          <label className="work-orders-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              type="search"
              placeholder="Buscar pedido o cliente"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
          </label>
        </div>

        {cargando ? (
          <div className="dashboard-empty-state">
            <span className="dashboard-empty-icon"><i className="bi bi-arrow-repeat"></i></span>
            <strong>Cargando tus pedidos...</strong>
          </div>
        ) : pedidosFiltrados.length === 0 ? (
          <div className="dashboard-empty-state">
            <span className="dashboard-empty-icon"><i className={`bi ${esPastelero ? 'bi-cake2' : 'bi-bicycle'}`}></i></span>
            <strong>{pedidos.length ? 'No encontramos pedidos con ese filtro.' : 'Tu bandeja está al día.'}</strong>
            <span>{pedidos.length ? 'Prueba con otro estado o término de búsqueda.' : 'Cuando te asignen un pedido, aparecerá aquí.'}</span>
          </div>
        ) : (
          <div className="work-order-grid">
            {pedidosFiltrados.map((pedido) => {
              const accion = accionPara(pedido);
              const esperandoPreparacion = !esPastelero
                && ['pendiente', 'en_preparacion'].includes(pedido.estado);
              const avance = esPastelero
                ? { pendiente: 0, en_preparacion: 52, listo: 100, enviado: 100, entregado: 100 }[pedido.estado] || 0
                : { listo: 0, enviado: 52, entregado: 100 }[pedido.estado] || 0;
              return (
                <article className="work-order-card" key={pedido.id_pedido}>
                  <div className="work-order-card-heading">
                    <div>
                      <span className="work-order-number">PEDIDO #{pedido.id_pedido}</span>
                      <h3>{pedido.cliente}</h3>
                    </div>
                    <span className={`dashboard-order-status status-${pedido.estado}`}>
                      {ETIQUETAS_ESTADO[pedido.estado] || pedido.estado}
                    </span>
                  </div>
                  <div className="work-order-date"><i className="bi bi-clock"></i>{formatoFecha(pedido.fecha_pedido)}</div>

                  <div className="work-order-progress" aria-label={`Avance del pedido: ${avance}%`}>
                    <div><span style={{ width: `${avance}%` }}></span></div>
                    <small>{esPastelero ? 'Preparación' : 'Entrega'} · {avance}%</small>
                  </div>

                  <div className="work-order-details">
                    <div className="work-order-address">
                      <span className="work-order-detail-icon"><i className="bi bi-geo-alt"></i></span>
                      <span><small>Dirección de entrega</small><strong>{pedido.direccion_entrega}</strong></span>
                    </div>
                    <div className="work-order-summary">
                      <span><i className="bi bi-box"></i>{pedido.unidades} {pedido.unidades === 1 ? 'unidad' : 'unidades'}</span>
                      <strong>{formatoPesos.format(pedido.total)}</strong>
                    </div>
                  </div>

                  <div className="work-order-actions">
                    <button className="work-secondary-button" onClick={() => verDetalle(pedido.id_pedido)}>
                      <i className="bi bi-card-list"></i> Ver productos
                    </button>
                    {accion ? (
                      <button
                        className="work-primary-button"
                        onClick={() => avanzar(pedido)}
                        disabled={guardandoId === pedido.id_pedido}
                      >
                        {guardandoId === pedido.id_pedido ? 'Actualizando...' : accion[1]}
                        <i className={`bi ${esPastelero ? 'bi-arrow-right' : 'bi-arrow-up-right'}`}></i>
                      </button>
                    ) : (
                      <span className={`work-complete-label${esperandoPreparacion ? ' work-waiting-label' : ''}`}>
                        <i className={`bi ${esperandoPreparacion ? 'bi-hourglass-split' : 'bi-check-circle-fill'}`}></i>
                        {esperandoPreparacion ? 'Esperando preparación' : 'Tarea completada'}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {(detalle || cargandoDetalle) && (
        <>
          <div className="modal d-block work-order-modal" tabIndex="-1">
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">{detalle ? `Pedido #${detalle.pedido.id_pedido}` : 'Detalle del pedido'}</h5>
                  <button type="button" className="btn-close" onClick={() => setDetalle(null)} aria-label="Cerrar"></button>
                </div>
                <div className="modal-body">
                  {cargandoDetalle && <p className="text-center text-muted">Cargando detalle...</p>}
                  {detalle && (
                    <>
                      <p><strong>Cliente:</strong> {detalle.pedido.cliente}</p>
                      {detalle.pedido.telefono_cliente && <p><strong>Teléfono:</strong> {detalle.pedido.telefono_cliente}</p>}
                      <p><strong>Dirección:</strong> {detalle.pedido.direccion_entrega}</p>
                      <h6>Productos</h6>
                      {detalle.items.map((item) => (
                        <div className="border rounded p-3 mb-2" key={item.id_detalle_carrito}>
                          <div className="d-flex justify-content-between">
                            <strong>{item.cantidad} × {item.nombre_producto}</strong>
                            <span>{formatoPesos.format(item.subtotal)}</span>
                          </div>
                          {[
                            ['Sabor', item.sabor],
                            ['Tamaño', item.tamano],
                            ['Relleno', item.relleno],
                            ['Topping', item.topping],
                            ['Decoración', item.decoracion],
                            ['Mensaje', item.mensaje_personalizado],
                          ].filter(([, valor]) => valor).map(([etiqueta, valor]) => (
                            <div className="small text-muted" key={etiqueta}>{etiqueta}: {valor}</div>
                          ))}
                        </div>
                      ))}
                      <div className="text-end fw-bold">Total: {formatoPesos.format(detalle.pedido.total)}</div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show"></div>
        </>
      )}
    </section>
  );
}
