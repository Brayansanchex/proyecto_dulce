import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { listarPedidos } from '../api/pedidosService';
import { listarProductos } from '../api/productosService';
import { listarCategorias } from '../api/categoriasService';
import { listarUsuarios } from '../api/usuariosService';

const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const accesos = [
  { ruta: '/dashboard/pedidos', texto: 'Revisar pedidos', detalle: 'Consulta estados y asignaciones', icono: 'bi-bag-check' },
  { ruta: '/dashboard/productos', texto: 'Administrar productos', detalle: 'Actualiza catálogo e inventario', icono: 'bi-cake2' },
  { ruta: '/dashboard/usuarios', texto: 'Gestionar equipo', detalle: 'Administra cuentas y roles', icono: 'bi-people' },
];

function estadoPedido(estado) {
  return {
    pendiente: 'Pendiente',
    en_preparacion: 'En preparación',
    listo: 'Listo',
    enviado: 'En camino',
    entregado: 'Entregado',
    cancelado: 'Cancelado',
  }[estado] || estado;
}

export default function DashboardHome() {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let activo = true;

    async function cargarResumen() {
      setCargando(true);
      setError('');
      try {
        const [pedidos, productos, categorias, usuarios] = await Promise.all([
          listarPedidos(),
          listarProductos(),
          listarCategorias(),
          listarUsuarios(),
        ]);
        if (activo) setDatos({ pedidos, productos, categorias, usuarios });
      } catch (err) {
        if (activo) {
          setError(err.response?.data?.mensaje || 'No se pudo cargar el resumen del panel');
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarResumen();
    return () => {
      activo = false;
    };
  }, [recarga]);

  const nombre = usuario?.nombres || usuario?.nombre || 'equipo';
  const pedidosActivos = datos?.pedidos.filter(
    (pedido) => !['entregado', 'cancelado'].includes(pedido.estado)
  ) || [];
  const productosDisponibles = datos?.productos.filter(
    (producto) => producto.estado === 'disponible'
  ) || [];
  const categoriasActivas = datos?.categorias.filter(
    (categoria) => categoria.estado === 'activa'
  ) || [];
  const personalActivo = datos?.usuarios.filter(
    (persona) => persona.estado === 'activo' && persona.rol !== 'cliente'
  ) || [];
  const inventarioBajo = productosDisponibles.filter((producto) => Number(producto.stock) <= 3).length;
  const metricas = [
    { etiqueta: 'Pedidos por gestionar', valor: pedidosActivos.length, nota: 'Pedidos aún no finalizados', icono: 'bi-bag-heart', tono: 'rose', ruta: '/dashboard/pedidos' },
    { etiqueta: 'Productos disponibles', valor: productosDisponibles.length, nota: inventarioBajo ? `${inventarioBajo} con poco inventario` : 'Catálogo activo', icono: 'bi-cake2', tono: 'peach', ruta: '/dashboard/productos' },
    { etiqueta: 'Categorías activas', valor: categoriasActivas.length, nota: 'Organización del catálogo', icono: 'bi-tags', tono: 'lavender', ruta: '/dashboard/categorias' },
    { etiqueta: 'Equipo activo', valor: personalActivo.length, nota: 'Cuentas de trabajo activas', icono: 'bi-people', tono: 'sage', ruta: '/dashboard/usuarios' },
  ];

  return (
    <section className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow"><i className="bi bi-stars"></i> TU ESPACIO DE TRABAJO</span>
          <h2>¡Hola, {nombre}! <em>Qué bueno verte.</em></h2>
          <p>Este es el resumen de hoy. Aquí puedes mantener cada detalle de la pastelería en orden.</p>
        </div>
        <button
          type="button"
          className="dashboard-refresh"
          onClick={() => setRecarga((anterior) => anterior + 1)}
          disabled={cargando}
        >
          <i className={`bi ${cargando ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'}`}></i>
          {cargando ? 'Actualizando' : 'Actualizar'}
        </button>
      </div>

      {error && <div className="alert alert-danger dashboard-alert">{error}</div>}

      <div className="dashboard-metrics">
        {metricas.map((metrica) => (
          <Link className="dashboard-metric-card" to={metrica.ruta} key={metrica.etiqueta}>
            <span className={`dashboard-metric-icon ${metrica.tono}`}>
              <i className={`bi ${metrica.icono}`}></i>
            </span>
            <span className="dashboard-metric-copy">
              <span>{metrica.etiqueta}</span>
              <strong>{cargando ? '—' : metrica.valor}</strong>
              <small>{cargando ? 'Cargando datos…' : metrica.nota}</small>
            </span>
            <i className="bi bi-arrow-up-right dashboard-metric-arrow"></i>
          </Link>
        ))}
      </div>

      <div className="dashboard-home-grid">
        <section className="dashboard-panel dashboard-recent-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-eyebrow">ACTIVIDAD RECIENTE</span>
              <h3>Últimos pedidos</h3>
            </div>
            <Link to="/dashboard/pedidos" className="dashboard-text-link">
              Ver todos <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
          {cargando ? (
            <div className="dashboard-empty-inline">Cargando pedidos...</div>
          ) : !datos?.pedidos.length ? (
            <div className="dashboard-empty-inline">
              <i className="bi bi-bag"></i>
              <span>Aún no hay pedidos registrados.</span>
            </div>
          ) : (
            <div className="dashboard-recent-list">
              {datos.pedidos.slice(0, 5).map((pedido) => (
                <div className="dashboard-recent-row" key={pedido.id_pedido}>
                  <span className="dashboard-order-icon"><i className="bi bi-receipt"></i></span>
                  <div className="dashboard-recent-customer">
                    <strong>Pedido #{pedido.id_pedido}</strong>
                    <small>{pedido.cliente} · {pedido.unidades} {pedido.unidades === 1 ? 'unidad' : 'unidades'}</small>
                  </div>
                  <span className={`dashboard-order-status status-${pedido.estado}`}>
                    {estadoPedido(pedido.estado)}
                  </span>
                  <strong className="dashboard-recent-total">{formatoPesos.format(pedido.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="dashboard-panel dashboard-shortcuts">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-eyebrow">ACCESOS DIRECTOS</span>
              <h3>¿Qué necesitas hacer?</h3>
            </div>
          </div>
          <div className="dashboard-shortcut-list">
            {accesos.map((acceso) => (
              <Link to={acceso.ruta} className="dashboard-shortcut" key={acceso.ruta}>
                <span className="dashboard-shortcut-icon"><i className={`bi ${acceso.icono}`}></i></span>
                <span><strong>{acceso.texto}</strong><small>{acceso.detalle}</small></span>
                <i className="bi bi-chevron-right"></i>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
