import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const opcionesPorRol = {
  admin: [
    { ruta: '/dashboard', texto: 'Resumen', icono: 'bi-grid-1x2' },
    { ruta: '/dashboard/productos', texto: 'Productos', icono: 'bi-cake2' },
    { ruta: '/dashboard/categorias', texto: 'Categorías', icono: 'bi-tags' },
    { ruta: '/dashboard/pedidos', texto: 'Pedidos', icono: 'bi-bag-check' },
    { ruta: '/dashboard/pqrs', texto: 'PQRS', icono: 'bi-chat-square-text' },
    { ruta: '/dashboard/usuarios', texto: 'Usuarios', icono: 'bi-people' },
  ],
  pastelero: [
    { ruta: '/pastelero', texto: 'Pedidos de producción', icono: 'bi-cake2' },
  ],
  repartidor: [
    { ruta: '/repartidor', texto: 'Mis entregas', icono: 'bi-bicycle' },
  ],
};

const etiquetasRol = {
  admin: 'Administración',
  pastelero: 'Producción',
  repartidor: 'Reparto',
};

export default function Sidebar() {
  const { usuario } = useAuth();
  const location = useLocation();
  const opciones = opcionesPorRol[usuario?.rol] || [];

  return (
    <aside className="dashboard-sidebar">
      <Link className="dashboard-brand" to={usuario?.rol === 'admin' ? '/dashboard' : `/${usuario?.rol}`}>
        <span className="dashboard-brand-mark">
          <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
        </span>
        <span className="dashboard-brand-copy">
          <strong>Dulce Capricho</strong>
          <small>Repostería con cariño</small>
        </span>
      </Link>

      <div className="dashboard-nav-label">{etiquetasRol[usuario?.rol] || 'Panel de trabajo'}</div>
      <nav className="dashboard-nav" aria-label="Navegación principal">
        {opciones.map((opcion) => (
          <NavLink
            key={opcion.ruta}
            to={opcion.ruta}
            end
            className={({ isActive }) =>
              `dashboard-nav-link${isActive || location.pathname === opcion.ruta ? ' active' : ''}`
            }
          >
            <i className={`bi ${opcion.icono}`} aria-hidden="true"></i>
            <span>{opcion.texto}</span>
            <i className="bi bi-chevron-right dashboard-nav-chevron" aria-hidden="true"></i>
          </NavLink>
        ))}
      </nav>

      <div className="dashboard-sidebar-note">
        <span><i className="bi bi-heart-fill"></i></span>
        <p>Hecho con cariño,<br />para momentos especiales.</p>
      </div>
    </aside>
  );
}
