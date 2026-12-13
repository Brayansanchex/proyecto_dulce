import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { listarCatalogo } from '../api/productosService';
import { useAuth } from '../context/AuthContext.jsx';
import { rutaInicialPorRol } from '../utils/rutasPorRol.js';

const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export default function LandingPage() {
  const { usuario, cargando: cargandoSesion } = useAuth();
  const navigate = useNavigate();
  const [productos, setProductos] = useState([]);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [errorProductos, setErrorProductos] = useState('');
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarCatalogo() {
      try {
        const catalogo = await listarCatalogo();
        if (activo) setProductos(catalogo);
      } catch (error) {
        if (activo) {
          setErrorProductos(error.response?.data?.mensaje || 'No pudimos cargar el catálogo en este momento.');
        }
      } finally {
        if (activo) setCargandoProductos(false);
      }
    }

    cargarCatalogo();
    return () => {
      activo = false;
    };
  }, []);

  function irAComprar() {
    if (usuario) {
      navigate(rutaInicialPorRol(usuario.rol));
      return;
    }
    navigate('/login');
  }

  function cerrarMenu() {
    setMenuAbierto(false);
  }

  if (cargandoSesion) {
    return <div className="landing-loading">Preparando algo dulce...</div>;
  }

  if (usuario) {
    return <Navigate to={rutaInicialPorRol(usuario.rol)} replace />;
  }

  return (
    <div className="storefront">
      <div className="announcement-bar">
        <span className="announcement-sparkle">✦</span>
        Un detalle dulce puede convertir cualquier día en una celebración
        <span className="announcement-sparkle">✦</span>
      </div>

      <header className="store-header">
        <div className="store-header-inner">
          <Link className="store-brand" to="/" onClick={cerrarMenu} aria-label="Dulce Capricho, inicio">
            <span className="store-brand-mark">
              <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
            </span>
            <span className="store-brand-copy">
              <strong>Dulce Capricho</strong>
              <small>Repostería con cariño</small>
            </span>
          </Link>

          <button
            type="button"
            className="store-menu-toggle"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
          >
            <i className={`bi ${menuAbierto ? 'bi-x-lg' : 'bi-list'}`}></i>
          </button>

          <nav className={`store-navigation${menuAbierto ? ' is-open' : ''}`} aria-label="Navegación principal">
            <a href="#inicio" onClick={cerrarMenu}>Inicio</a>
            <a href="#catalogo" onClick={cerrarMenu}>Catálogo</a>
            <a href="#personaliza" onClick={cerrarMenu}>Personaliza</a>
            <a href="#nosotros" onClick={cerrarMenu}>Nosotros</a>
            <a href="#contacto" onClick={cerrarMenu}>Contacto</a>
          </nav>

          <div className="store-header-actions">
            <button type="button" className="store-cart-button" onClick={irAComprar} aria-label="Ir a comprar">
              <i className="bi bi-bag"></i>
              <span>Mi pedido</span>
            </button>
            <Link to="/login" className="store-login-button">Ingresar</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="store-hero" id="inicio">
          <div className="store-hero-inner">
            <div className="store-hero-copy">
              <span className="eyebrow"><span></span> HECHO CON AMOR, PENSADO PARA TI</span>
              <h1>Un antojo dulce,<br />un momento <em>inolvidable.</em></h1>
              <p>
                Tortas, postres y cupcakes preparados para compartir, celebrar
                o simplemente regalarte algo rico.
              </p>
              <div className="store-hero-actions">
                <a className="store-primary-button" href="#catalogo">
                  Descubre el menú <i className="bi bi-arrow-right"></i>
                </a>
                <a className="store-secondary-button" href="#nosotros">
                  Conócenos
                </a>
              </div>
              <div className="store-hero-note">
                <span className="store-note-icon"><i className="bi bi-heart-fill"></i></span>
                <span>Un toque especial en cada preparación</span>
              </div>
            </div>

            <div className="store-hero-art" aria-label="Ilustración de una torta decorada">
              <div className="hero-art-orbit hero-art-orbit-one"></div>
              <div className="hero-art-orbit hero-art-orbit-two"></div>
              <span className="hero-art-sparkle sparkle-one">✦</span>
              <span className="hero-art-sparkle sparkle-two">✧</span>
              <span className="hero-art-sparkle sparkle-three">✦</span>
              <div className="hero-art-sticker">
                <i className="bi bi-stars"></i>
                <span>Un poquito<br />de felicidad</span>
              </div>
              <div className="hero-cake">
                <div className="cake-top">
                  <span className="cake-berry berry-one"></span>
                  <span className="cake-berry berry-two"></span>
                  <span className="cake-berry berry-three"></span>
                  <span className="cake-leaf leaf-one"></span>
                  <span className="cake-leaf leaf-two"></span>
                </div>
                <div className="cake-icing">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
                <div className="cake-layer">
                  <span className="cake-decoration"></span>
                  <span className="cake-decoration"></span>
                  <span className="cake-decoration"></span>
                  <span className="cake-decoration"></span>
                </div>
                <div className="cake-filling"></div>
                <div className="cake-base"></div>
                <div className="cake-plate"></div>
              </div>
              <div className="hero-art-caption">
                <span>Preparado para celebrar</span>
                <i className="bi bi-heart-fill"></i>
              </div>
            </div>
          </div>
          <a className="hero-scroll-cue" href="#catalogo" aria-label="Explorar catálogo">
            <i className="bi bi-chevron-down"></i>
          </a>
        </section>

        <section className="store-benefits" aria-label="Lo que hace especial a Dulce Capricho">
          <div className="store-benefit">
            <span className="benefit-icon"><i className="bi bi-hand-thumbs-up"></i></span>
            <span><strong>Hecho con cariño</strong><small>Detalles para disfrutar</small></span>
          </div>
          <div className="benefit-divider"></div>
          <div className="store-benefit">
            <span className="benefit-icon"><i className="bi bi-stars"></i></span>
            <span><strong>A tu manera</strong><small>Personaliza tu pedido</small></span>
          </div>
          <div className="benefit-divider"></div>
          <div className="store-benefit">
            <span className="benefit-icon"><i className="bi bi-box-heart"></i></span>
            <span><strong>Listo para compartir</strong><small>Un dulce gran momento</small></span>
          </div>
        </section>

        <section className="store-catalog section-space" id="catalogo">
          <div className="section-heading">
            <div>
              <span className="eyebrow"><span></span> NUESTRO CATÁLOGO</span>
              <h2>Pequeñas delicias,<br /><em>grandes sonrisas.</em></h2>
            </div>
            <p>Explora lo que tenemos disponible y elige tu próximo momento favorito.</p>
          </div>

          {errorProductos && <div className="store-error" role="alert">{errorProductos}</div>}
          {cargandoProductos ? (
            <div className="catalog-message"><span className="store-spinner"></span>Cargando delicias...</div>
          ) : productos.length === 0 ? (
            <div className="catalog-message">
              Por ahora no hay productos disponibles. Vuelve pronto para descubrir nuevas delicias.
            </div>
          ) : (
            <div className="store-product-grid">
              {productos.slice(0, 3).map((producto, index) => (
                <article className="store-product-card" key={producto.id_producto}>
                  <div className={`store-product-image product-tone-${index % 3}`}>
                    {producto.imagen ? (
                      <img src={producto.imagen} alt={producto.nombre_producto} loading="lazy" />
                    ) : (
                      <div className="product-placeholder" aria-hidden="true">
                        <span className="product-placeholder-halo"></span>
                        <i className="bi bi-cake2-fill"></i>
                        <span className="product-placeholder-sparkle">✦</span>
                      </div>
                    )}
                    <span className="product-category">{producto.nombre_categoria}</span>
                  </div>
                  <div className="store-product-content">
                    <div className="store-product-title">
                      <h3>{producto.nombre_producto}</h3>
                      <span className="product-available"><span></span> Disponible</span>
                    </div>
                    <p>{producto.descripcion || 'Una delicia preparada con mucho cariño.'}</p>
                    <div className="store-product-bottom">
                      <strong>{formatoPesos.format(producto.precio)}</strong>
                      <button type="button" onClick={irAComprar}>
                        Elegir <i className="bi bi-arrow-up-right"></i>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {productos.length > 3 && (
            <div className="catalog-more">
              <button type="button" className="store-secondary-button" onClick={irAComprar}>
                Ver todo el catálogo <i className="bi bi-arrow-right"></i>
              </button>
            </div>
          )}
        </section>

        <section className="custom-order-section" id="personaliza">
          <div className="custom-order-decoration decoration-one"></div>
          <div className="custom-order-decoration decoration-two"></div>
          <div className="custom-order-content">
            <span className="eyebrow"><span></span> UN POSTRE MUY TUYO</span>
            <h2>Tu idea favorita,<br /><em>convertida en postre.</em></h2>
            <p>
              Elige tus sabores y detalles especiales al armar tu pedido.
              Nosotros ponemos el cariño.
            </p>
            <button type="button" className="store-light-button" onClick={irAComprar}>
              Crear mi pedido <i className="bi bi-arrow-right"></i>
            </button>
          </div>
          <div className="custom-order-illustration" aria-hidden="true">
            <span className="custom-illustration-circle"></span>
            <i className="bi bi-cake2-fill"></i>
            <span className="custom-illustration-heart">♥</span>
            <span className="custom-illustration-star">✦</span>
          </div>
        </section>

        <section className="store-story section-space" id="nosotros">
          <div className="story-art" aria-hidden="true">
            <div className="story-art-circle"></div>
            <div className="story-art-card">
              <span className="story-art-flower">✿</span>
              <i className="bi bi-cup-hot-fill"></i>
              <span>hecho con<br />mucho amor</span>
            </div>
            <span className="story-art-doodle">♡</span>
          </div>
          <div className="story-copy">
            <span className="eyebrow"><span></span> UN CAPRICHO QUE SE COMPARTE</span>
            <h2>Lo más bonito<br />es <em>hacerlo especial.</em></h2>
            <p>
              En Dulce Capricho creemos que los momentos sencillos también merecen
              algo rico. Por eso cada pedido incluye la posibilidad de añadir tus
              sabores, detalles y mensajes favoritos.
            </p>
            <a href="#catalogo" className="story-link">
              Encuentra tu favorito <i className="bi bi-arrow-right"></i>
            </a>
          </div>
        </section>

        <section className="store-contact" id="contacto">
          <div>
            <span className="eyebrow"><span></span> ¿SE TE ANTOJÓ?</span>
            <h2>Hoy puede ser un día <em>más dulce.</em></h2>
          </div>
          <button type="button" className="store-primary-button" onClick={irAComprar}>
            Haz tu pedido <i className="bi bi-arrow-right"></i>
          </button>
        </section>
      </main>

      <footer className="store-footer">
        <Link className="store-brand footer-brand" to="/">
          <span className="store-brand-mark">
            <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
          </span>
          <span className="store-brand-copy">
            <strong>Dulce Capricho</strong>
            <small>Repostería con cariño</small>
          </span>
        </Link>
        <span>Hecho para endulzar tus momentos.</span>
        <a href="#inicio">Volver arriba <i className="bi bi-arrow-up"></i></a>
      </footer>
    </div>
  );
}
