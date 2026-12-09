import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { rutaInicialPorRol } from '../utils/rutasPorRol.js';
import { Link } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);

  async function manejarEnvio(evento) {
    evento.preventDefault();
    setError('');
    setEnviado(true);

    try {
      const usuario = await login(email, password);
      navigate(rutaInicialPorRol(usuario.rol), { replace: true });
    } catch (err) {
      const mensajeBackend = err?.response?.data?.mensaje;
      setError(mensajeBackend || 'No se pudo conectar con el servidor. Verifica que el backend esté corriendo.');
    } finally {
      setEnviado(false);
    }
  }

  return (
    <div className="login-wrapper login-page">
      <Link to="/" className="login-back-link"><i className="bi bi-arrow-left"></i> Volver a la tienda</Link>
      <div className="card shadow-lg border-0 login-card">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <span className="login-brand-mark"><i className="bi bi-cake2-fill"></i></span>
            <h1 className="h4 mt-2 mb-0">Dulce Capricho</h1>
            <p className="text-muted small mb-0">Qué alegría tenerte por aquí</p>
          </div>

          {error && <div className="alert alert-danger py-2">{error}</div>}

          <form onSubmit={manejarEnvio}>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="tu@correo.com"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="mb-3">
              <label className="form-label" htmlFor="password">Contraseña</label>
              <input
                id="password"
                type="password"
                className="form-control"
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={enviado}>
              {enviado ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}