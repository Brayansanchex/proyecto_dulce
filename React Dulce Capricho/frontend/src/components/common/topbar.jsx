import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const titulosRuta = {
  '/dashboard': 'Resumen general',
  '/dashboard/productos': 'Productos',
  '/dashboard/categorias': 'Categorías',
  '/dashboard/pedidos': 'Pedidos',
  '/dashboard/usuarios': 'Usuarios',
  '/pastelero': 'Pedidos de producción',
  '/repartidor': 'Mis entregas',
};

const etiquetasRol = {
  admin: 'Administración',
  pastelero: 'Pastelero',
  repartidor: 'Repartidor',
};

export default function Topbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nombre = usuario?.nombres || usuario?.nombre || 'Equipo';
  const apellido = usuario?.apellidos || usuario?.apellido || '';
  const iniciales = `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase();
  const fecha = new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  function cerrarSesion() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar-title">
        <span className="dashboard-topbar-date">{fecha}</span>
        <h1>{titulosRuta[location.pathname] || 'Dulce Capricho'}</h1>
      </div>
      <div className="dashboard-topbar-account">
        <div className="dashboard-account-avatar" aria-hidden="true">{iniciales}</div>
        <div className="dashboard-account-copy">
          <strong>{nombre} {apellido}</strong>
          <span>{etiquetasRol[usuario?.rol] || usuario?.rol}</span>
        </div>
        <button className="dashboard-logout" onClick={cerrarSesion} title="Cerrar sesión">
          <i className="bi bi-box-arrow-right" aria-hidden="true"></i>
          <span>Salir</span>
        </button>
      </div>
    </header>
  );
}
