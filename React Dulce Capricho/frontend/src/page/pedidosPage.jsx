import { useEffect, useMemo, useState } from 'react';
import {
  listarPedidos,
  obtenerPedido,
  actualizarPedido,
  actualizarEstadoPago,
} from '../api/pedidosService';
import { listarUsuarios } from '../api/usuariosService';

// Formato de pesos colombianos: $60.000
const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const ESTADOS = [
  { valor: 'pendiente', texto: 'Pendiente', clase: 'bg-secondary' },
  { valor: 'en_preparacion', texto: 'En preparación', clase: 'bg-info text-dark' },
  { valor: 'listo', texto: 'Listo', clase: 'bg-primary' },
  { valor: 'enviado', texto: 'Enviado', clase: 'bg-warning text-dark' },
  { valor: 'entregado', texto: 'Entregado', clase: 'bg-success' },
  { valor: 'cancelado', texto: 'Cancelado', clase: 'bg-danger' },
];

const CLASE_PAGO = {
  pendiente: 'bg-warning text-dark',
  aprobado: 'bg-success',
  rechazado: 'bg-danger',
  reembolsado: 'bg-secondary',
  cancelado: 'bg-secondary',
};

// Busca el texto y el color del estado de un pedido
function infoEstado(valor) {
  return ESTADOS.find((e) => e.valor === valor) || ESTADOS[0];
}

function formatoFecha(valor) {
  if (!valor) return '-';
  return new Date(valor).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

// Arma la lista de detalles de personalizacion que si tienen valor
function detallesDe(item) {
  return [
    ['Sabor', item.sabor],
    ['Tamaño', item.tamano],
    ['Relleno', item.relleno],
    ['Topping', item.topping],
    ['Decoración', item.decoracion],
    ['Mensaje', item.mensaje_personalizado],
  ].filter(([, valor]) => valor);
}

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [detalle, setDetalle] = useState(null); // { pedido, items, pagos }
  const [formulario, setFormulario] = useState({ estado: 'pendiente', id_pastelero: '', id_repartidor: '' });
  const [guardando, setGuardando] = useState(false);
  const [guardandoPago, setGuardandoPago] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState('');

  // Trae los pedidos y los usuarios (para elegir pastelero y repartidor)
  async function cargarDatos() {
    try {
      setError('');
      const [listaPedidos, listaUsuarios] = await Promise.all([listarPedidos(), listarUsuarios()]);
      setPedidos(listaPedidos);
      setUsuarios(listaUsuarios);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar los pedidos');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  async function abrirDetalle(id) {
    setModalAbierto(true);
    setCargandoDetalle(true);
    setErrorDetalle('');
    setDetalle(null);

    try {
      const datos = await obtenerPedido(id);
      setDetalle(datos);
      setFormulario({
        estado: datos.pedido.estado,
        id_pastelero: datos.pedido.id_pastelero ?? '',
        id_repartidor: datos.pedido.id_repartidor ?? '',
      });
    } catch (err) {
      setErrorDetalle(err.response?.data?.mensaje || 'No se pudo cargar el pedido');
    } finally {
      setCargandoDetalle(false);
    }
  }

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (formulario.estado === 'cancelado' &&
        !window.confirm('¿Cancelar este pedido pendiente? Se restaurarán las existencias y no se realizará el cobro.')) {
      return;
    }

    setErrorDetalle('');
    setGuardando(true);

    try {
      await actualizarPedido(detalle.pedido.id_pedido, {
        estado: formulario.estado,
        id_pastelero: formulario.id_pastelero === '' ? null : Number(formulario.id_pastelero),
        id_repartidor: formulario.id_repartidor === '' ? null : Number(formulario.id_repartidor),
      });
      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      setErrorDetalle(err.response?.data?.mensaje || 'No se pudo guardar el pedido');
    } finally {
      setGuardando(false);
    }
  }

  async function revisarPago(estado) {
    if (!detalle) return;
    if (estado === 'rechazado' &&
        !window.confirm('¿Rechazar el pago, cancelar el pedido y devolver las unidades al inventario?')) {
      return;
    }

    setErrorDetalle('');
    setGuardandoPago(true);
    try {
      const idPedido = detalle.pedido.id_pedido;
      await actualizarEstadoPago(idPedido, estado);
      setDetalle(await obtenerPedido(idPedido));
      await cargarDatos();
    } catch (err) {
      setErrorDetalle(err.response?.data?.mensaje || 'No se pudo actualizar el pago');
    } finally {
      setGuardandoPago(false);
    }
  }

  // Cantidad de pedidos por estado (para los botones de filtro)
  const conteo = useMemo(() => {
    const total = { todos: pedidos.length };
    ESTADOS.forEach((e) => {
      total[e.valor] = 0;
    });
    pedidos.forEach((p) => {
      total[p.estado] += 1;
    });
    return total;
  }, [pedidos]);

  // Filtros: estado y texto (numero de pedido, cliente o correo)
  const texto = busqueda.trim().toLowerCase();
  const pedidosFiltrados = pedidos.filter(
    (p) =>
      (filtroEstado === 'todos' || p.estado === filtroEstado) &&
      (String(p.id_pedido).includes(texto) ||
        p.cliente.toLowerCase().includes(texto) ||
        p.correo_cliente.toLowerCase().includes(texto))
  );

  // Pasteleros y repartidores activos (mas el que ya tenga asignado el pedido)
  const pasteleros = usuarios.filter(
    (u) => u.rol === 'pastelero' && (u.estado === 'activo' || u.id_usuario === Number(formulario.id_pastelero))
  );
  const repartidores = usuarios.filter(
    (u) => u.rol === 'repartidor' && (u.estado === 'activo' || u.id_usuario === Number(formulario.id_repartidor))
  );

  // Datos del pedido abierto
  const cerrado = detalle ? ['entregado', 'cancelado'].includes(detalle.pedido.estado) : false;
  const pagoActual = detalle?.pagos[detalle.pagos.length - 1];
  const puedeProcesar = pagoActual?.estado === 'aprobado' ||
    (pagoActual?.metodo_pago === 'efectivo' && pagoActual?.estado === 'pendiente');
  const subtotalProductos = detalle
    ? detalle.items.reduce((suma, item) => suma + item.subtotal, 0)
    : 0;
  const totalNoCuadra = detalle
    ? Math.round(subtotalProductos + detalle.pedido.costo_envio) !== Math.round(detalle.pedido.total)
    : false;

  return (
    <section className="dashboard-page">
      <h3 className="mb-3">Pedidos</h3>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          className={`btn btn-sm rounded-pill ${filtroEstado === 'todos' ? 'btn-primary' : 'btn-outline-primary'}`}
          onClick={() => setFiltroEstado('todos')}
        >
          Todos ({conteo.todos})
        </button>
        {ESTADOS.map((e) => (
          <button
            key={e.valor}
            className={`btn btn-sm rounded-pill ${filtroEstado === e.valor ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setFiltroEstado(e.valor)}
          >
            {e.texto} ({conteo[e.valor]})
          </button>
        ))}
      </div>

      <input
        type="search"
        className="form-control mb-3"
        placeholder="Buscar por número de pedido, cliente o correo..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card shadow-sm border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th className="text-center">Unidades</th>
                <th className="text-end">Total</th>
                <th>Estado</th>
                <th>Pago</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="8" className="text-center py-4">Cargando...</td>
                </tr>
              )}

              {!cargando && pedidosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center py-4 text-muted">
                    No hay pedidos para mostrar
                  </td>
                </tr>
              )}

              {pedidosFiltrados.map((p) => (
                <tr key={p.id_pedido}>
                  <td><strong>#{p.id_pedido}</strong></td>
                  <td>{formatoFecha(p.fecha_pedido)}</td>
                  <td>
                    {p.cliente}
                    <div className="small text-muted">{p.correo_cliente}</div>
                  </td>
                  <td className="text-center">{p.unidades}</td>
                  <td className="text-end">{formatoPesos.format(p.total)}</td>
                  <td>
                    <span className={`badge ${infoEstado(p.estado).clase}`}>{infoEstado(p.estado).texto}</span>
                  </td>
                  <td>
                    {p.estado_pago ? (
                      <>
                        <span className={`badge text-capitalize ${CLASE_PAGO[p.estado_pago] || 'bg-secondary'}`}>
                          {p.estado_pago}
                        </span>
                        <div className="small text-muted text-capitalize">{p.metodo_pago}</div>
                      </>
                    ) : (
                      <span className="badge bg-light text-dark">Sin pago</span>
                    )}
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => abrirDetalle(p.id_pedido)}
                      title="Ver detalle"
                    >
                      <i className="bi bi-eye me-1"></i>Ver
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ventana con el detalle del pedido */}
      {modalAbierto && (
        <>
          <div className="modal d-block dashboard-modal" tabIndex="-1" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <form onSubmit={guardar}>
                  <div className="modal-header">
                    <h5 className="modal-title">
                      {detalle ? `Pedido #${detalle.pedido.id_pedido}` : 'Pedido'}
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setModalAbierto(false)}></button>
                  </div>

                  <div className="modal-body">
                    {cargandoDetalle && <p className="text-center text-muted py-4">Cargando...</p>}
                    {errorDetalle && <div className="alert alert-danger py-2">{errorDetalle}</div>}

                    {detalle && (
                      <>
                        <div className="row g-3 mb-3">
                          <div className="col-md-6">
                            <div className="small text-muted">Cliente</div>
                            <strong>{detalle.pedido.cliente}</strong>
                            <div className="small">{detalle.pedido.correo_cliente}</div>
                            {detalle.pedido.telefono_cliente && (
                              <div className="small">{detalle.pedido.telefono_cliente}</div>
                            )}
                          </div>
                          <div className="col-md-6">
                            <div className="small text-muted">Entrega</div>
                            <strong>{detalle.pedido.direccion_entrega}</strong>
                            <div className="small">Pedido: {formatoFecha(detalle.pedido.fecha_pedido)}</div>
                          </div>
                        </div>

                        <h6>Productos</h6>
                        <div className="table-responsive mb-3">
                          <table className="table table-sm align-middle">
                            <thead className="table-light">
                              <tr>
                                <th>Producto</th>
                                <th className="text-center">Cant.</th>
                                <th className="text-end">Precio</th>
                                <th className="text-end">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detalle.items.length === 0 && (
                                <tr>
                                  <td colSpan="4" className="text-center text-muted py-3">
                                    Este pedido no tiene productos en su carrito
                                  </td>
                                </tr>
                              )}
                              {detalle.items.map((item) => (
                                <tr key={item.id_detalle_carrito}>
                                  <td>
                                    <strong>{item.nombre_producto}</strong>
                                    {detallesDe(item).map(([etiqueta, valor]) => (
                                      <div key={etiqueta} className="small text-muted">
                                        {etiqueta}: {valor}
                                      </div>
                                    ))}
                                  </td>
                                  <td className="text-center">{item.cantidad}</td>
                                  <td className="text-end">{formatoPesos.format(item.precio_unitario)}</td>
                                  <td className="text-end">{formatoPesos.format(item.subtotal)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="d-flex flex-column align-items-end mb-3">
                          <div>Productos: {formatoPesos.format(subtotalProductos)}</div>
                          <div>Envío: {formatoPesos.format(detalle.pedido.costo_envio)}</div>
                          <div className="fs-5 fw-bold">Total: {formatoPesos.format(detalle.pedido.total)}</div>
                          {totalNoCuadra && (
                            <small className="text-danger">
                              El total registrado no coincide con productos + envío.
                            </small>
                          )}
                        </div>

                        <h6>Pagos</h6>
                        {detalle.pagos.length === 0 ? (
                          <p className="text-muted small">Este pedido todavía no tiene pagos registrados.</p>
                        ) : (
                          <>
                            <ul className="list-group mb-3">
                              {detalle.pagos.map((pago) => (
                                <li key={pago.id_pago} className="list-group-item d-flex justify-content-between align-items-center gap-2">
                                  <span className="text-capitalize">
                                    {pago.metodo_pago}
                                    {pago.referencia_pago && (
                                      <span className="d-block small text-muted">Ref. {pago.referencia_pago}</span>
                                    )}
                                  </span>
                                  <span className="text-end">
                                    {formatoPesos.format(pago.monto)}{' '}
                                    <span className={`badge text-capitalize ${CLASE_PAGO[pago.estado] || 'bg-secondary'}`}>
                                      {pago.estado}
                                    </span>
                                    {pago.fecha_pago && (
                                      <span className="d-block small text-muted">{formatoFecha(pago.fecha_pago)}</span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {pagoActual?.estado === 'pendiente' && pagoActual.metodo_pago === 'efectivo' && (
                              <div className="alert alert-info py-2 small">
                                El pago en efectivo se marcará aprobado cuando el repartidor confirme la entrega.
                              </div>
                            )}
                            {pagoActual?.estado === 'pendiente' && pagoActual.metodo_pago !== 'efectivo' && (
                              <div className="payment-review-box">
                                <p>
                                  Verifica el pago fuera de la tienda antes de aprobarlo. Al aprobar,
                                  se asigna automáticamente el personal activo disponible. Al rechazarlo,
                                  se cancela el pedido y se devuelve el inventario.
                                </p>
                                <div className="d-flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    className="btn btn-success"
                                    onClick={() => revisarPago('aprobado')}
                                    disabled={guardandoPago}
                                  >
                                    <i className="bi bi-check-circle me-1"></i>
                                    {guardandoPago ? 'Guardando...' : 'Confirmar pago recibido'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    onClick={() => revisarPago('rechazado')}
                                    disabled={guardandoPago}
                                  >
                                    Rechazar pago
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        <h6>Gestión del pedido</h6>
                        {cerrado && (
                          <div className="alert alert-secondary py-2">
                            Este pedido está {infoEstado(detalle.pedido.estado).texto.toLowerCase()} y ya no se puede modificar.
                          </div>
                        )}
                        {!puedeProcesar && !cerrado && (
                          <div className="alert alert-warning py-2 small">
                            Confirma el pago antes de asignar al pastelero y al repartidor o avanzar el pedido.
                          </div>
                        )}
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="form-label">Estado</label>
                            <select
                              name="estado"
                              className="form-select"
                              value={formulario.estado}
                              onChange={manejarCambio}
                              disabled={cerrado || !puedeProcesar}
                            >
                              {ESTADOS.map((e) => (
                                <option key={e.valor} value={e.valor}>{e.texto}</option>
                              ))}
                            </select>
                          </div>

                          <div className="col-md-4">
                            <label className="form-label">Pastelero</label>
                            <select
                              name="id_pastelero"
                              className="form-select"
                              value={formulario.id_pastelero}
                              onChange={manejarCambio}
                              disabled={cerrado || !puedeProcesar}
                            >
                              <option value="">Sin asignar</option>
                              {pasteleros.map((u) => (
                                <option key={u.id_usuario} value={u.id_usuario}>
                                  {u.nombre} {u.apellido}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="col-md-4">
                            <label className="form-label">Repartidor</label>
                            <select
                              name="id_repartidor"
                              className="form-select"
                              value={formulario.id_repartidor}
                              onChange={manejarCambio}
                              disabled={cerrado || !puedeProcesar}
                            >
                              <option value="">Sin asignar</option>
                              {repartidores.map((u) => (
                                <option key={u.id_usuario} value={u.id_usuario}>
                                  {u.nombre} {u.apellido}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setModalAbierto(false)}>
                      Cerrar
                    </button>
                    {detalle && !cerrado && (
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={guardando || !puedeProcesar}
                      >
                        {guardando ? 'Guardando...' : 'Guardar cambios'}
                      </button>
                    )}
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