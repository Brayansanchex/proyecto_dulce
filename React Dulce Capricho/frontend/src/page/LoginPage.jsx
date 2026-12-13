import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { rutaInicialPorRol } from '../utils/rutasPorRol.js';

const bienvenidaPorRol = {
  admin: 'tu panel de administración',
  cliente: 'la tienda y tus pedidos',
  pastelero: 'el panel de producción',
  repartidor: 'el panel de entregas',
};

export default function LoginPage() {
  const { login, registrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const esRegistro = location.pathname === '/registro';
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [direccion, setDireccion] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);
  const ahora = new Date();
  const fechaMaxima = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);

  async function manejarEnvio(evento) {
    evento.preventDefault();
    setError('');

    if (esRegistro && password !== confirmacion) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setEnviado(true);
    try {
      const usuario = esRegistro
        ? await registrar({
          nombre,
          apellido,
          tipo_documento: tipoDocumento,
          numero_documento: numeroDocumento,
          fecha_nacimiento: fechaNacimiento,
          telefono,
          email,
          ciudad,
          direccion,
          password,
        })
        : await login(email, password);
      const bienvenida = esRegistro
        ? `¡Registro exitoso! Te damos la bienvenida, ${usuario.nombres}. Tu cuenta de cliente ya está lista.`
        : `¡Te damos la bienvenida, ${usuario.nombres}! Ya puedes ingresar a ${bienvenidaPorRol[usuario.rol] || 'Dulce Capricho'}.`;
      navigate(rutaInicialPorRol(usuario.rol), {
        replace: true,
        state: { bienvenida },
      });
    } catch (err) {
      const mensajeBackend = err?.response?.data?.mensaje;
      setError(mensajeBackend || 'No se pudo conectar con el servidor. Verifica que el backend esté corriendo.');
    } finally {
      setEnviado(false);
    }
  }

  return (
    <div className={`login-wrapper login-page${esRegistro ? ' registration-page' : ''}`}>
      <Link to="/" className="login-back-link"><i className="bi bi-arrow-left"></i> Volver a la tienda</Link>
      <div className={`card shadow-lg border-0 login-card${esRegistro ? ' registration-card' : ''}`}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <span className="login-brand-mark">
              <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
            </span>
            <h1 className="h4 mt-2 mb-0">{esRegistro ? 'Únete a Dulce Capricho' : 'Dulce Capricho'}</h1>
            <p className="text-muted small mb-0">
              {esRegistro ? 'Completa tus datos para crear tu cuenta de cliente' : 'Qué alegría tenerte por aquí'}
            </p>
          </div>

          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

          <form onSubmit={manejarEnvio}>
            {esRegistro && (
              <div className="row g-2">
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="nombre">Nombre</label>
                  <input
                    id="nombre"
                    type="text"
                    className="form-control"
                    maxLength="100"
                    autoComplete="given-name"
                    value={nombre}
                    onChange={(evento) => setNombre(evento.target.value)}
                    required
                  />
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="apellido">Apellido</label>
                  <input
                    id="apellido"
                    type="text"
                    className="form-control"
                    maxLength="100"
                    autoComplete="family-name"
                    value={apellido}
                    onChange={(evento) => setApellido(evento.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {esRegistro && (
              <div className="row g-2">
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="tipo-documento">Tipo de documento</label>
                  <select
                    id="tipo-documento"
                    className="form-select"
                    value={tipoDocumento}
                    onChange={(evento) => setTipoDocumento(evento.target.value)}
                    required
                  >
                    <option value="">Selecciona...</option>
                    <option value="CC">Cédula de ciudadanía</option>
                    <option value="CE">Cédula de extranjería</option>
                    <option value="TI">Tarjeta de identidad</option>
                    <option value="Pasaporte">Pasaporte</option>
                    <option value="NIT">NIT</option>
                  </select>
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="numero-documento">Número de documento</label>
                  <input
                    id="numero-documento"
                    type="text"
                    className="form-control"
                    maxLength="30"
                    autoComplete="off"
                    value={numeroDocumento}
                    onChange={(evento) => setNumeroDocumento(evento.target.value)}
                    required
                  />
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="fecha-nacimiento">Fecha de nacimiento</label>
                  <input
                    id="fecha-nacimiento"
                    type="date"
                    className="form-control"
                    max={fechaMaxima}
                    autoComplete="bday"
                    value={fechaNacimiento}
                    onChange={(evento) => setFechaNacimiento(evento.target.value)}
                    required
                  />
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="telefono">Teléfono</label>
                  <input
                    id="telefono"
                    type="tel"
                    className="form-control"
                    maxLength="20"
                    autoComplete="tel"
                    value={telefono}
                    onChange={(evento) => setTelefono(evento.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <div className="mb-3">
              <label className="form-label" htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="tu@correo.com"
                maxLength="150"
                autoComplete="email"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                required
                autoFocus
              />
            </div>

            {esRegistro && (
              <div className="row g-2">
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="ciudad">Ciudad</label>
                  <input
                    id="ciudad"
                    type="text"
                    className="form-control"
                    maxLength="100"
                    autoComplete="address-level2"
                    value={ciudad}
                    onChange={(evento) => setCiudad(evento.target.value)}
                    required
                  />
                </div>
                <div className="col-sm-6 mb-3">
                  <label className="form-label" htmlFor="direccion">Dirección</label>
                  <input
                    id="direccion"
                    type="text"
                    className="form-control"
                    maxLength="255"
                    autoComplete="street-address"
                    value={direccion}
                    onChange={(evento) => setDireccion(evento.target.value)}
                    required
                  />
                </div>
                <div className="col-12 mb-3">
                  <label className="form-label" htmlFor="rol">Rol</label>
                  <input id="rol" type="text" className="form-control" value="Cliente" readOnly />
                  <small className="text-muted">Las cuentas del equipo las crea administración.</small>
                </div>
              </div>
            )}

            <div className="mb-3">
              <label className="form-label" htmlFor="password">Contraseña</label>
              <input
                id="password"
                type="password"
                className="form-control"
                minLength="8"
                maxLength="72"
                autoComplete={esRegistro ? 'new-password' : 'current-password'}
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
                required
              />
              {esRegistro && <small className="text-muted">Usa al menos 8 caracteres.</small>}
            </div>

            {esRegistro && (
              <div className="mb-3">
                <label className="form-label" htmlFor="confirmacion">Confirma tu contraseña</label>
                <input
                  id="confirmacion"
                  type="password"
                  className="form-control"
                  minLength="8"
                  maxLength="72"
                  autoComplete="new-password"
                  value={confirmacion}
                  onChange={(evento) => setConfirmacion(evento.target.value)}
                  required
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary w-100" disabled={enviado}>
              {enviado
                ? (esRegistro ? 'Creando tu cuenta...' : 'Iniciando sesión...')
                : (esRegistro ? 'Crear cuenta de cliente' : 'Iniciar sesión')}
            </button>
          </form>

          <p className="login-switch-mode">
            {esRegistro ? '¿Ya tienes una cuenta?' : '¿Eres nuevo en Dulce Capricho?'}
            {' '}
            <Link to={esRegistro ? '/login' : '/registro'}>
              {esRegistro ? 'Inicia sesión' : 'Regístrate'}
            </Link>
          </p>
          {esRegistro && (
            <p className="login-registration-note">
              El registro está disponible para clientes. Las cuentas del equipo las crea administración.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
