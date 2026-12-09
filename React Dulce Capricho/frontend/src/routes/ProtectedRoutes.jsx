import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { rutaInicialPorRol } from '../utils/rutasPorRol.js';

// Protege las rutas: solo deja pasar si hay sesion activa y el rol esta permitido
export default function ProtectedRoutes({ rolesPermitidos }) {
  const { estaAutenticado, cargando, usuario } = useAuth();

  // Mientras se revisa el localStorage no decidimos nada
  if (cargando) {
    return <div className="text-center mt-5">Cargando...</div>;
  }

  // Sin sesion: al login
  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }

  // Con sesión pero con otro rol: vuelve al inicio que corresponde a su cuenta
  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to={rutaInicialPorRol(usuario.rol)} replace />;
  }

  // Todo bien: se muestran las rutas hijas
  return <Outlet />;
}