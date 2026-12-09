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

const CLASE_ESTADO = {
  pendiente: 'bg-secondary',
  en_preparacion: 'bg-info text-dark',
  listo: 'bg-primary',
  enviado: 'bg-warning text-dark',
  entregado: 'bg-success',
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
  const [guardandoId, setGuardandoId] = useState(null);
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  async function cargarPedidos() {
    try {
      setError('');
      setPedidos(await listarPedidos());
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar los pedidos asignados');
    } finally {
      setCargando(false);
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

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h3 className="mb-1">{esPastelero ? 'Pedidos de producción' : 'Mis entregas'}</h3>
          <p className="text-muted mb-0">
            {esPastelero
              ? 'Prepara los pedidos asignados y actualiza su avance.'
              : 'Consulta las direcciones y confirma cada entrega.'}
          </p>
        </div>
        <button className="btn btn-outline-primary" onClick={cargarPedidos}>
          <i className="bi bi-arrow-clockwise me-1"></i>Actualizar
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {cargando ? (
        <div className="text-center text-muted py-5">Cargando pedidos...</div>
      ) : pedidos.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className={`bi ${esPastelero ? 'bi-cake2' : 'bi-bicycle'} fs-1 text-primary`}></i>
            <p className="mt-2 mb-0">No tienes pedidos asignados por ahora.</p>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {pedidos.map((pedido) => {
            const accion = accionPara(pedido);
            return (
              <div className="col-12 col-xl-6" key={pedido.id_pedido}>
                <article className="card h-100 border-0 shadow-sm">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <h5 className="mb-1">Pedido #{pedido.id_pedido}</h5>
                        <div className="small text-muted">{formatoFecha(pedido.fecha_pedido)}</div>
                      </div>
                      <span className={`badge ${CLASE_ESTADO[pedido.estado] || 'bg-secondary'}`}>
                        {ETIQUETAS_ESTADO[pedido.estado] || pedido.estado}
                      </span>
                    </div>
                    <hr />
                    <dl className="row mb-3">
                      <dt className="col-sm-4">Cliente</dt>
                      <dd className="col-sm-8">{pedido.cliente}</dd>
                      <dt className="col-sm-4">Dirección</dt>
                      <dd className="col-sm-8">{pedido.direccion_entrega}</dd>
                      <dt className="col-sm-4">Pedido</dt>
                      <dd className="col-sm-8">{pedido.unidades} unidades · {formatoPesos.format(pedido.total)}</dd>
                    </dl>
                    <div className="d-flex flex-wrap gap-2">
                      <button className="btn btn-outline-primary btn-sm" onClick={() => verDetalle(pedido.id_pedido)}>
                        <i className="bi bi-eye me-1"></i>Ver productos
                      </button>
                      {accion && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => avanzar(pedido)}
                          disabled={guardandoId === pedido.id_pedido}
                        >
                          {guardandoId === pedido.id_pedido ? 'Actualizando...' : accion[1]}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {(detalle || cargandoDetalle) && (
        <>
          <div className="modal d-block" tabIndex="-1">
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
    </div>
  );
}
