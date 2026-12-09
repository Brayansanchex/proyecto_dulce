import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const opcionesPorRol = {
  admin: [
    { ruta: '/dashboard', texto: 'Inicio', icono: 'bi-house' },
    { ruta: '/dashboard/productos', texto: 'Productos', icono: 'bi-cake2' },
    { ruta: '/dashboard/categorias', texto: 'Categorías', icono: 'bi-tags' },
    { ruta: '/dashboard/pedidos', texto: 'Pedidos', icono: 'bi-bag-check' },
    { ruta: '/dashboard/usuarios', texto: 'Usuarios', icono: 'bi-person-gear' },
  ],
  cliente: [
    { ruta: '/cliente', texto: 'Tienda', icono: 'bi-shop' },
    { ruta: '/cliente?seccion=pedidos', texto: 'Mis pedidos', icono: 'bi-bag-check' },
  ],
  pastelero: [
    { ruta: '/pastelero', texto: 'Pedidos de producción', icono: 'bi-cake2' },
  ],
  repartidor: [
    { ruta: '/repartidor', texto: 'Mis entregas', icono: 'bi-bicycle' },
  ],
};

export default function Sidebar() {
  const { usuario } = useAuth();
  const location = useLocation();
  const opciones = opcionesPorRol[usuario?.rol] || [];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <i className="bi bi-cake2 me-2"></i>Dulce Capricho
      </div>
      <nav className="nav flex-column">
        {opciones.map((opcion) => (
          <NavLink
            key={opcion.ruta}
            to={opcion.ruta}
            end={opcion.ruta === '/dashboard'}
            className={() => {
              const activo = opcion.ruta.includes('?')
                ? `${location.pathname}${location.search}` === opcion.ruta
                : location.pathname === opcion.ruta && !location.search;
              return `sidebar-link${activo ? ' active' : ''}`;
            }}
          >
            <i className={`bi ${opcion.icono} me-2`}></i>
            {opcion.texto}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}