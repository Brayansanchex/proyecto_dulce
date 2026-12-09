import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { rutaInicialPorRol } from '../utils/rutasPorRol.js';

export default function NotFoundPage() {
  const { usuario } = useAuth();

  return (
    <div className="container text-center mt-5">
      <h1 className="display-4">404</h1>
      <p>La página que buscas no existe.</p>
      <Link to={rutaInicialPorRol(usuario?.rol)} className="btn btn-primary">Volver al inicio</Link>
    </div>
  );
}