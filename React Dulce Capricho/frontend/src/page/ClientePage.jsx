import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  cancelarPedido as cancelarPedidoServicio,
  crearPedido,
  listarPedidos,
  obtenerPedido,
} from '../api/pedidosService';
import { listarCatalogo, listarToppings } from '../api/productosService';
import { useAuth } from '../context/AuthContext.jsx';
import PqrsClientePage from './PqrsClientePage.jsx';

const COSTO_ENVIO = 5000;
const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const CAMPOS_PERSONALIZACION = [
  ['sabor', 'Sabor', 80],
  ['tamano', 'Tamaño', 50],
  ['relleno', 'Relleno', 100],
  ['topping', 'Topping', 150],
  ['decoracion', 'Decoración', 150],
  ['mensaje_personalizado', 'Mensaje personalizado', 150],
];

const ESTADOS = [
  { valor: 'pendiente', texto: 'Pendiente', icono: 'bi-hourglass-split' },
  { valor: 'en_preparacion', texto: 'En preparación', icono: 'bi-cake2' },
  { valor: 'listo', texto: 'Listo', icono: 'bi-box-seam' },
  { valor: 'enviado', texto: 'En camino', icono: 'bi-bicycle' },
  { valor: 'entregado', texto: 'Entregado', icono: 'bi-house-heart' },
];

const ETIQUETAS_ESTADO = {
  pendiente: 'Pendiente',
  en_preparacion: 'En preparación',
  listo: 'Listo para enviar',
  enviado: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

function formatoFecha(valor) {
  return valor
    ? new Date(valor).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : '-';
}

function EstadoPedido({ estado }) {
  return (
    <span className={`customer-status customer-status-${estado}`}>
      <span></span>{ETIQUETAS_ESTADO[estado] || estado}
    </span>
  );
}

function ProgresoPedido({ estado }) {
  if (estado === 'cancelado') {
    return <div className="customer-order-cancelled"><i className="bi bi-x-circle"></i> Este pedido fue cancelado.</div>;
  }

  const pasoActual = ESTADOS.findIndex((paso) => paso.valor === estado);
  return (
    <ol className="customer-order-progress" aria-label={`Estado del pedido: ${ETIQUETAS_ESTADO[estado] || estado}`}>
      {ESTADOS.map((paso, index) => {
        const completado = pasoActual >= index;
        const actual = pasoActual === index;
        return (
          <li className={`${completado ? 'is-complete' : ''}${actual ? ' is-current' : ''}`} key={paso.valor}>
            <span className="progress-step-icon"><i className={`bi ${paso.icono}`}></i></span>
            <span className="progress-step-label">{paso.texto}</span>
          </li>
        );
      })}
    </ol>
  );
}

function precioTopping(toppings, nombre) {
  return Number(toppings.find((topping) => topping.nombre === nombre)?.precio || 0);
}

function CampoPersonalizacion({ campo, etiqueta, maxLength, valor, onChange, producto, toppings }) {
  const tamanoDelProducto = campo === 'tamano'
    ? producto?.nombre_producto.match(/\b(pequeño|mediano|grande)$/i)?.[1]
    : null;

  return (
    <label className={campo === 'mensaje_personalizado' ? 'is-wide' : ''}>
      <span>{etiqueta}</span>
      {campo === 'topping' ? (
        <select value={valor || ''} onChange={(evento) => onChange(evento.target.value)}>
          <option value="">Sin topping</option>
          {toppings.map((topping) => (
            <option value={topping.nombre} key={topping.nombre}>
              {topping.nombre} + {formatoPesos.format(topping.precio)}
            </option>
          ))}
        </select>
      ) : campo === 'mensaje_personalizado' ? (
        <textarea
          maxLength={maxLength}
          rows="3"
          placeholder="Escribe el mensaje para tu postre (opcional)"
          value={valor || ''}
          onChange={(evento) => onChange(evento.target.value)}
        />
      ) : (
        <input
          maxLength={maxLength}
          placeholder={tamanoDelProducto ? '' : `Tu preferencia de ${etiqueta.toLocaleLowerCase('es-CO')} (opcional)`}
          value={tamanoDelProducto || valor || ''}
          readOnly={Boolean(tamanoDelProducto)}
          onChange={(evento) => onChange(evento.target.value)}
        />
      )}
      {campo === 'topping' && (
        <small className="customer-topping-hint">
          {valor
            ? `Se suman ${formatoPesos.format(precioTopping(toppings, valor))} al precio por unidad.`
            : 'Puedes elegir un topping o dejarlo sin agregado.'}
        </small>
      )}
    </label>
  );
}

function TarjetasProducto({ productos, onPersonalizar }) {
  if (productos.length === 0) {
    return (
      <div className="customer-empty-state">
        <i className="bi bi-cake2"></i>
        <h3>No hay productos disponibles</h3>
        <p>Vuelve pronto para descubrir nuevas delicias.</p>
      </div>
    );
  }

  return (
    <div className="store-product-grid customer-product-grid">
      {productos.map((producto, index) => (
        <article className="store-product-card customer-product-card" key={producto.id_producto}>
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
            {producto.stock <= 3 && <span className="customer-stock-hint">¡Últimas unidades!</span>}
          </div>
          <div className="store-product-content">
            <div className="store-product-title">
              <h3>{producto.nombre_producto}</h3>
              <span className="product-available"><span></span> Disponible</span>
            </div>
            <p>{producto.descripcion || 'Una delicia preparada con mucho cariño.'}</p>
            <div className="customer-card-extra">
              <span><i className="bi bi-stars"></i> Personalizable</span>
              <span>{producto.stock} disponibles</span>
            </div>
            <div className="store-product-bottom">
              <strong>{formatoPesos.format(producto.precio)}</strong>
              <button type="button" onClick={() => onPersonalizar(producto)}>
                Personalizar <i className="bi bi-plus-lg"></i>
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function ClientePage() {
  const { usuario, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const seccionSolicitada = searchParams.get('seccion');
  const seccion = ['catalogo', 'personalizar', 'pedidos', 'pqrs'].includes(seccionSolicitada)
    ? seccionSolicitada
    : 'inicio';

  const [productos, setProductos] = useState([]);
  const [toppings, setToppings] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todas');
  const [idProductoFormulario, setIdProductoFormulario] = useState('');
  const [camposFormulario, setCamposFormulario] = useState({});
  const [cantidadFormulario, setCantidadFormulario] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [personalizacion, setPersonalizacion] = useState({});
  const [cantidad, setCantidad] = useState(1);
  const [direccion, setDireccion] = useState('');
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [comprando, setComprando] = useState(false);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState('');
  const [cancelandoId, setCancelandoId] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [bienvenida, setBienvenida] = useState(location.state?.bienvenida || '');

  async function cargarDatos() {
    try {
      setError('');
      const [listaProductos, listaPedidos, listaToppings] = await Promise.all([
        listarCatalogo(),
        listarPedidos(),
        listarToppings(),
      ]);
      setProductos(listaProductos);
      setPedidos(listaPedidos);
      setToppings(listaToppings);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar la tienda y tus pedidos');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    async function iniciar() {
      try {
        const [listaProductos, listaPedidos, listaToppings] = await Promise.all([
          listarCatalogo(),
          listarPedidos(),
          listarToppings(),
        ]);
        if (activo) {
          setProductos(listaProductos);
          setPedidos(listaPedidos);
          setToppings(listaToppings);
        }
      } catch (err) {
        if (activo) setError(err.response?.data?.mensaje || 'No se pudieron cargar la tienda y tus pedidos');
      } finally {
        if (activo) setCargando(false);
      }
    }

    iniciar();
    return () => {
      activo = false;
    };
  }, []);

  const categorias = useMemo(
    () => ['Todas', ...new Set(productos.map((producto) => producto.nombre_categoria))],
    [productos]
  );

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-CO');
    return productos.filter((producto) => (
      (categoriaSeleccionada === 'Todas' || producto.nombre_categoria === categoriaSeleccionada) &&
      (!texto ||
        producto.nombre_producto.toLocaleLowerCase('es-CO').includes(texto) ||
        producto.nombre_categoria.toLocaleLowerCase('es-CO').includes(texto) ||
        (producto.descripcion || '').toLocaleLowerCase('es-CO').includes(texto))
    ));
  }, [busqueda, categoriaSeleccionada, productos]);
  const productoFormulario = productos.find(
    (producto) => String(producto.id_producto) === idProductoFormulario
  ) || productos[0];

  const totalCarrito = useMemo(
    () => carrito.reduce((total, item) => total + item.precio * item.cantidad, 0),
    [carrito]
  );
  const unidadesCarrito = useMemo(
    () => carrito.reduce((total, item) => total + item.cantidad, 0),
    [carrito]
  );
  const pedidosActivos = pedidos.filter((pedido) => !['entregado', 'cancelado'].includes(pedido.estado)).length;

  function abrirPersonalizacion(producto) {
    setProductoSeleccionado(producto);
    setPersonalizacion({});
    setCantidad(1);
  }

  function agregarProductoAlCarrito(producto, campos, cantidadProducto) {
    const precioBase = Number(producto.precio);
    const valorTopping = precioTopping(toppings, campos.topping);
    setCarrito((actual) => [
      ...actual,
      {
        ...campos,
        idLocal: `${Date.now()}-${Math.random()}`,
        id_producto: producto.id_producto,
        nombre_producto: producto.nombre_producto,
        precioBase,
        valorTopping,
        precio: precioBase + valorTopping,
        stock: producto.stock,
        cantidad: Number(cantidadProducto),
      },
    ]);
    setCarritoAbierto(true);
  }

  function agregarAlCarrito(evento) {
    evento.preventDefault();
    agregarProductoAlCarrito(productoSeleccionado, personalizacion, cantidad);
    setProductoSeleccionado(null);
  }

  function agregarPersonalizacionAlCarrito(evento) {
    evento.preventDefault();
    if (!productoFormulario) {
      setError('Selecciona un producto para personalizar');
      return;
    }
    agregarProductoAlCarrito(productoFormulario, camposFormulario, cantidadFormulario);
    setCamposFormulario({});
    setCantidadFormulario(1);
  }

  function cambiarCantidad(idLocal, diferencia) {
    setCarrito((actual) => actual.map((item) => {
      if (item.idLocal !== idLocal) return item;
      return { ...item, cantidad: Math.min(item.stock, Math.max(1, item.cantidad + diferencia)) };
    }));
  }

  function irASeccion(nuevaSeccion) {
    setSearchParams(nuevaSeccion === 'inicio' ? {} : { seccion: nuevaSeccion });
    setMenuAbierto(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cerrarSesion() {
    logout();
    navigate('/', { replace: true });
  }

  async function confirmarPedido(evento) {
    evento.preventDefault();
    setError('');
    setPedidoCreado('');
    setComprando(true);
    try {
      const resultado = await crearPedido({
        direccion_entrega: direccion,
        metodo_pago: metodoPago,
        referencia_pago: referenciaPago,
        items: carrito.map(({ id_producto, cantidad: cantidadItem, ...campos }) => ({
          id_producto,
          cantidad: cantidadItem,
          ...Object.fromEntries(CAMPOS_PERSONALIZACION.map(([campo]) => [campo, campos[campo] || ''])),
        })),
      });
      setPedidoCreado(
        `Pedido #${resultado.id_pedido} creado por ${formatoPesos.format(resultado.total)}. El pago quedó registrado como pendiente.`
      );
      setCarrito([]);
      setDireccion('');
      setReferenciaPago('');
      setCarritoAbierto(false);
      await cargarDatos();
      irASeccion('pedidos');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo crear el pedido');
    } finally {
      setComprando(false);
    }
  }

  async function verDetalle(id) {
    setCargandoDetalle(true);
    setDetalle(null);
    try {
      setDetalle(await obtenerPedido(id));
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar el detalle del pedido');
    } finally {
      setCargandoDetalle(false);
    }
  }

  async function cancelarPedido(pedido) {
    if (!window.confirm(`¿Cancelar el pedido #${pedido.id_pedido}? Se devolverán sus productos al inventario.`)) {
      return;
    }

    setError('');
    setPedidoCreado('');
    setCancelandoId(pedido.id_pedido);
    try {
      await cancelarPedidoServicio(pedido.id_pedido);
      setPedidoCreado(`El pedido #${pedido.id_pedido} fue cancelado. No se realizó ningún cobro.`);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cancelar el pedido');
    } finally {
      setCancelandoId(null);
    }
  }

  return (
    <div className="customer-storefront">
      <div className="announcement-bar">
        <span className="announcement-sparkle">✦</span>
        Un detalle dulce puede convertir cualquier día en una celebración
        <span className="announcement-sparkle">✦</span>
      </div>

      {bienvenida && (
        <div className="role-welcome-banner customer-role-welcome" role="status">
          <i className="bi bi-stars"></i>
          <span>{bienvenida}</span>
          <button type="button" onClick={() => setBienvenida('')} aria-label="Cerrar bienvenida">
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
      )}

      <header className="store-header">
        <div className="store-header-inner customer-header-inner">
          <Link className="store-brand" to="/cliente" onClick={() => irASeccion('inicio')} aria-label="Dulce Capricho, tienda">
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

          <nav className={`store-navigation${menuAbierto ? ' is-open' : ''}`} aria-label="Navegación de cliente">
            <button type="button" className={seccion === 'inicio' ? 'is-active' : ''} onClick={() => irASeccion('inicio')}>
              Inicio
            </button>
            <button type="button" className={seccion === 'catalogo' ? 'is-active' : ''} onClick={() => irASeccion('catalogo')}>
              Catálogo
            </button>
            <button type="button" className={seccion === 'personalizar' ? 'is-active' : ''} onClick={() => irASeccion('personalizar')}>
              Personaliza
            </button>
            <button type="button" className={seccion === 'pedidos' ? 'is-active' : ''} onClick={() => irASeccion('pedidos')}>
              Mis pedidos
            </button>
            <button type="button" className={seccion === 'pqrs' ? 'is-active' : ''} onClick={() => irASeccion('pqrs')}>
              Ayuda y PQRS
            </button>
          </nav>

          <div className="store-header-actions customer-header-actions">
            <button
              type="button"
              className="store-cart-button customer-cart-button"
              onClick={() => setCarritoAbierto(true)}
              aria-label={`Abrir carrito, ${unidadesCarrito} productos`}
            >
              <i className="bi bi-bag"></i>
              <span>Mi carrito</span>
              <b>{unidadesCarrito}</b>
            </button>
            <div className="customer-account">
              <span className="customer-avatar">{usuario?.nombres?.charAt(0) || 'C'}</span>
              <span className="customer-account-name">{usuario?.nombres}</span>
              <button type="button" className="customer-logout" onClick={cerrarSesion} title="Cerrar sesión" aria-label="Cerrar sesión">
                <i className="bi bi-box-arrow-right"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        {error && (
          <div className="customer-page-alert" role="alert">
            <i className="bi bi-exclamation-circle"></i>{error}
            <button type="button" aria-label="Cerrar aviso" onClick={() => setError('')}><i className="bi bi-x-lg"></i></button>
          </div>
        )}
        {pedidoCreado && (
          <div className="customer-success-toast" role="status">
            <i className="bi bi-check-circle-fill"></i>
            <span>{pedidoCreado}</span>
            <button type="button" aria-label="Cerrar aviso" onClick={() => setPedidoCreado('')}><i className="bi bi-x-lg"></i></button>
          </div>
        )}

        {seccion === 'pqrs' && <PqrsClientePage onVolver={() => irASeccion('inicio')} />}

        {seccion === 'inicio' && (
          <>
            <section className="customer-hero" id="cliente-inicio">
              <div className="customer-hero-copy">
                <span className="eyebrow"><span></span> TU RINCÓN DULCE</span>
                <h1>Hola, {usuario?.nombres || 'qué bueno verte'}.<br />¿Qué se te <em>antoja hoy?</em></h1>
                <p>Encuentra algo rico para compartir o crea un postre con tus sabores favoritos.</p>
                <div className="customer-hero-actions">
                  <button type="button" className="store-primary-button" onClick={() => irASeccion('catalogo')}>
                    Explorar catálogo <i className="bi bi-arrow-down"></i>
                  </button>
                  <button type="button" className="store-secondary-button" onClick={() => setCarritoAbierto(true)}>
                    <i className="bi bi-bag-heart"></i> Ver carrito
                  </button>
                </div>
                <div className="customer-mini-stats">
                  <div><strong>{productos.length}</strong><span>opciones disponibles</span></div>
                  <div><strong>{pedidos.length}</strong><span>pedidos realizados</span></div>
                  <div><strong>{pedidosActivos}</strong><span>en seguimiento</span></div>
                </div>
              </div>
              <div className="customer-hero-visual" aria-hidden="true">
                <div className="customer-hero-halo"></div>
                <span className="customer-hero-sparkle customer-sparkle-one">✦</span>
                <span className="customer-hero-sparkle customer-sparkle-two">✧</span>
                <div className="customer-hero-cake">
                  <span className="customer-cake-top"><i className="bi bi-heart-fill"></i></span>
                  <span className="customer-cake-layer"></span>
                  <span className="customer-cake-filling"></span>
                  <span className="customer-cake-base"></span>
                  <span className="customer-cake-plate"></span>
                </div>
                <div className="customer-hero-note"><i className="bi bi-stars"></i> Hecho a tu gusto</div>
              </div>
            </section>

            <section className="customer-discovery-section">
              <div className="section-heading customer-section-heading">
                <div>
                  <span className="eyebrow"><span></span> RECIÉN HECHO PARA TI</span>
                  <h2>Empieza a explorar<br /><em>algo delicioso.</em></h2>
                </div>
                <p>Mira algunas de nuestras opciones y descubre las páginas de catálogo y personalización.</p>
              </div>

              {cargando ? (
                <div className="catalog-message"><span className="store-spinner"></span>Buscando tus delicias...</div>
              ) : (
                <TarjetasProducto productos={productos.slice(0, 3)} onPersonalizar={abrirPersonalizacion} />
              )}

              <div className="customer-discovery-links">
                <button type="button" onClick={() => irASeccion('catalogo')}>
                  <span><i className="bi bi-grid"></i></span>
                  <span><strong>Ver todo el catálogo</strong><small>Busca por nombre y categoría</small></span>
                  <i className="bi bi-arrow-right"></i>
                </button>
                <button type="button" onClick={() => irASeccion('personalizar')}>
                  <span><i className="bi bi-stars"></i></span>
                  <span><strong>Crea algo a tu gusto</strong><small>Elige producto y agrega detalles</small></span>
                  <i className="bi bi-arrow-right"></i>
                </button>
              </div>
            </section>
          </>
        )}

        {seccion === 'catalogo' && (
          <section className="customer-orders-section customer-catalog-page">
            <div className="customer-orders-heading">
              <div>
                <span className="eyebrow"><span></span> PREPARADO PARA TI</span>
                <h1>Explora el<br /><em>catálogo.</em></h1>
                <p>Encuentra tu favorito, filtra por categoría o busca por nombre.</p>
              </div>
              <label className="customer-search customer-catalog-search">
                <i className="bi bi-search"></i>
                <input
                  type="search"
                  placeholder="Buscar tortas, cupcakes..."
                  aria-label="Buscar productos"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                />
                {busqueda && (
                  <button type="button" aria-label="Limpiar búsqueda" onClick={() => setBusqueda('')}>
                    <i className="bi bi-x-circle-fill"></i>
                  </button>
                )}
              </label>
            </div>

            <div className="customer-catalog-controls">
              <div className="customer-category-tabs" role="group" aria-label="Filtrar por categoría">
                {categorias.map((categoria) => (
                  <button
                    type="button"
                    key={categoria}
                    className={categoriaSeleccionada === categoria ? 'is-active' : ''}
                    onClick={() => setCategoriaSeleccionada(categoria)}
                  >
                    {categoria === 'Todas' && <i className="bi bi-grid"></i>}
                    {categoria}
                  </button>
                ))}
              </div>
            </div>

            {cargando ? (
              <div className="catalog-message"><span className="store-spinner"></span>Cargando tus delicias...</div>
            ) : productosFiltrados.length === 0 ? (
              <div className="customer-empty-state">
                <i className="bi bi-search-heart"></i>
                <h3>No encontramos ese antojo</h3>
                <p>Prueba con otro nombre o elige una categoría diferente.</p>
                <button type="button" className="store-secondary-button" onClick={() => { setBusqueda(''); setCategoriaSeleccionada('Todas'); }}>
                  Ver todos los productos
                </button>
              </div>
            ) : (
              <TarjetasProducto productos={productosFiltrados} onPersonalizar={abrirPersonalizacion} />
            )}
          </section>
        )}

        {seccion === 'personalizar' && (
          <>
            <section className="customer-personalize-banner customer-personalize-page-banner">
              <div className="customer-personalize-copy">
                <span className="eyebrow"><span></span> UN TOQUE MUY TUYO</span>
                <h1>Tu postre,<br /><em>tus reglas.</em></h1>
                <p>Escoge un producto y cuéntanos cómo lo imaginas. Puedes elegir sabor, relleno, decoración y agregar un mensaje especial.</p>
              </div>
              <div className="customer-personalize-art" aria-hidden="true">
                <span></span><i className="bi bi-cake2-fill"></i><b>♡</b>
              </div>
            </section>

            <section className="customer-orders-section customer-personalize-page">
              <div className="customer-orders-heading">
                <div>
                  <span className="eyebrow"><span></span> ELIGE TU BASE</span>
                  <h2>¿Qué vamos a<br /><em>crear hoy?</em></h2>
                  <p>Cuéntanos qué producto quieres y cómo te gustaría personalizarlo.</p>
                </div>
                <button type="button" className="store-secondary-button" onClick={() => irASeccion('catalogo')}>
                  <i className="bi bi-grid"></i> Volver al catálogo
                </button>
              </div>
              {cargando ? (
                <div className="catalog-message"><span className="store-spinner"></span>Cargando tus delicias...</div>
              ) : productoFormulario ? (
                <div className="customer-custom-form-layout">
                  <form className="customer-personalize-form" onSubmit={agregarPersonalizacionAlCarrito}>
                    <div className="customer-form-intro">
                      <span className="eyebrow"><span></span> DISEÑA TU PEDIDO</span>
                      <h3>Elige cada detalle</h3>
                      <p>Cuéntanos tus preferencias. Los campos son opcionales.</p>
                    </div>

                    <label className="customer-custom-select">
                      <span>Producto base</span>
                      <select
                        aria-label="Producto base"
                        value={productoFormulario.id_producto}
                        onChange={(evento) => {
                          setIdProductoFormulario(evento.target.value);
                          setCantidadFormulario(1);
                        }}
                        required
                      >
                        {productos.map((producto) => (
                          <option key={producto.id_producto} value={producto.id_producto}>
                            {producto.nombre_producto} · {formatoPesos.format(producto.precio)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="customer-custom-fields">
                      {CAMPOS_PERSONALIZACION.map(([campo, etiqueta, maxLength]) => (
                        <CampoPersonalizacion
                          key={campo}
                          campo={campo}
                          etiqueta={etiqueta}
                          maxLength={maxLength}
                          valor={camposFormulario[campo]}
                          onChange={(valor) => setCamposFormulario((anterior) => ({ ...anterior, [campo]: valor }))}
                          producto={productoFormulario}
                          toppings={toppings}
                        />
                      ))}
                    </div>

                    <div className="customer-custom-form-footer">
                      <label className="customer-custom-quantity">
                        <span>Cantidad</span>
                        <input
                          type="number"
                          min="1"
                          max={productoFormulario.stock}
                          value={cantidadFormulario}
                          onChange={(evento) => setCantidadFormulario(Number(evento.target.value))}
                          required
                        />
                      </label>
                      <div className="customer-custom-submit">
                        <span>
                          Subtotal estimado
                          <strong>{formatoPesos.format((Number(productoFormulario.precio) + precioTopping(toppings, camposFormulario.topping)) * cantidadFormulario)}</strong>
                        </span>
                        <button
                          type="submit"
                          className="store-primary-button"
                          disabled={!Number.isInteger(Number(cantidadFormulario)) || cantidadFormulario < 1 || cantidadFormulario > productoFormulario.stock}
                        >
                          Agregar al carrito <i className="bi bi-bag-plus"></i>
                        </button>
                      </div>
                    </div>
                  </form>

                  <aside className="customer-custom-form-aside">
                    <div className="customer-custom-preview">
                      <span className="eyebrow"><span></span> TU ELECCIÓN</span>
                      {productoFormulario.imagen ? (
                        <img src={productoFormulario.imagen} alt={productoFormulario.nombre_producto} />
                      ) : (
                        <span className="customer-custom-preview-icon"><i className="bi bi-cake2-fill"></i></span>
                      )}
                      <h3>{productoFormulario.nombre_producto}</h3>
                      <p>{productoFormulario.descripcion || 'Preparado especialmente para ti.'}</p>
                      <strong>{formatoPesos.format(productoFormulario.precio)} <small>por unidad</small></strong>
                    </div>
                    <div className="customer-custom-steps">
                      <h3>Así de fácil</h3>
                      <p><span>1</span> Elige el producto y tus detalles.</p>
                      <p><span>2</span> Agrégalo al carrito y completa la entrega.</p>
                      <p><span>3</span> Revisaremos tu pedido antes de prepararlo.</p>
                    </div>
                  </aside>
                </div>
              ) : (
                <div className="customer-empty-state">
                  <i className="bi bi-cake2"></i>
                  <h3>No hay productos para personalizar</h3>
                  <p>Vuelve al catálogo para revisar las opciones disponibles.</p>
                  <button type="button" className="store-primary-button" onClick={() => irASeccion('catalogo')}>Ver catálogo</button>
                </div>
              )}
            </section>
          </>
        )}

        {seccion === 'pedidos' && (
          <section className="customer-orders-section">
            <div className="customer-orders-heading">
              <div>
                <span className="eyebrow"><span></span> TU HISTORIAL</span>
                <h1>Mis pedidos<br /><em>dulces.</em></h1>
                <p>Revisa el estado y los detalles de tus compras.</p>
              </div>
              <button type="button" className="store-primary-button" onClick={() => irASeccion('catalogo')}>
                <i className="bi bi-shop"></i> Seguir comprando
              </button>
            </div>

            {cargando ? (
              <div className="catalog-message"><span className="store-spinner"></span>Cargando tus pedidos...</div>
            ) : pedidos.length === 0 ? (
              <div className="customer-empty-state">
                <i className="bi bi-bag-heart"></i>
                <h3>Aún no tienes pedidos</h3>
                <p>Tu próxima delicia está a unos pasos.</p>
                <button type="button" className="store-primary-button" onClick={() => irASeccion('catalogo')}>Explorar catálogo</button>
              </div>
            ) : (
              <div className="customer-orders-grid">
                {pedidos.map((pedido) => (
                  <article className="customer-order-card" key={pedido.id_pedido}>
                    <div className="customer-order-card-top">
                      <div>
                        <span className="customer-order-number">PEDIDO #{pedido.id_pedido}</span>
                        <h2>{pedido.unidades} {pedido.unidades === 1 ? 'delicia' : 'delicias'}</h2>
                      </div>
                      <EstadoPedido estado={pedido.estado} />
                    </div>
                    <div className="customer-order-meta">
                      <span><i className="bi bi-calendar3"></i>{formatoFecha(pedido.fecha_pedido)}</span>
                      <span><i className="bi bi-geo-alt"></i>{pedido.direccion_entrega}</span>
                    </div>
                    <ProgresoPedido estado={pedido.estado} />
                    <div className="customer-order-card-bottom">
                      <div>
                        <small>Total del pedido</small>
                        <strong>{formatoPesos.format(pedido.total)}</strong>
                      </div>
                      <div className="customer-order-actions">
                        <button type="button" className="store-secondary-button" onClick={() => verDetalle(pedido.id_pedido)}>
                          Ver detalle <i className="bi bi-arrow-right"></i>
                        </button>
                        {pedido.estado === 'pendiente' && pedido.estado_pago === 'pendiente' && (
                          <button
                            type="button"
                            className="store-secondary-button customer-order-cancel-button"
                            onClick={() => cancelarPedido(pedido)}
                            disabled={cancelandoId === pedido.id_pedido}
                          >
                            {cancelandoId === pedido.id_pedido ? 'Cancelando...' : 'Cancelar pedido'}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="customer-payment-note">
                      <i className="bi bi-credit-card"></i> Pago:{' '}
                      <span className="text-capitalize">{pedido.estado_pago || 'sin registrar'}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="store-footer customer-footer">
        <Link className="store-brand footer-brand" to="/cliente" onClick={() => irASeccion('inicio')}>
          <span className="store-brand-mark">
            <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
          </span>
          <span className="store-brand-copy"><strong>Dulce Capricho</strong><small>Repostería con cariño</small></span>
        </Link>
        <span>Tu próximo momento favorito comienza con un antojo.</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Volver arriba <i className="bi bi-arrow-up"></i>
        </button>
      </footer>

      {carritoAbierto && (
        <div className="customer-drawer-layer">
          <button
            type="button"
            className="customer-drawer-backdrop"
            aria-label="Cerrar carrito"
            onClick={() => setCarritoAbierto(false)}
          ></button>
          <aside className="customer-cart-drawer" aria-label="Tu carrito" aria-modal="true" role="dialog">
            <div className="customer-drawer-heading">
              <div>
                <span className="eyebrow"><span></span> TU SELECCIÓN</span>
                <h2>Tu carrito <span>({unidadesCarrito})</span></h2>
              </div>
              <button type="button" className="customer-drawer-close" onClick={() => setCarritoAbierto(false)} aria-label="Cerrar carrito">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {carrito.length === 0 ? (
              <div className="customer-cart-empty">
                <span><i className="bi bi-bag-heart"></i></span>
                <h3>Tu carrito está esperando</h3>
                <p>Agrega una delicia del catálogo para empezar.</p>
                <button type="button" className="store-primary-button" onClick={() => { setCarritoAbierto(false); irASeccion('catalogo'); }}>
                  Explorar catálogo
                </button>
              </div>
            ) : (
              <>
                <div className="customer-cart-items">
                  {carrito.map((item) => (
                    <article className="customer-cart-item" key={item.idLocal}>
                      <div className="customer-cart-item-art"><i className="bi bi-cake2-fill"></i></div>
                      <div className="customer-cart-item-info">
                        <strong>{item.nombre_producto}</strong>
                        <span>
                          {formatoPesos.format(item.precioBase)} c/u
                          {item.valorTopping > 0 && ` · topping ${formatoPesos.format(item.valorTopping)}`}
                        </span>
                        {CAMPOS_PERSONALIZACION.filter(([campo]) => item[campo]).map(([campo, etiqueta]) => (
                          <small key={campo}>{etiqueta}: {item[campo]}</small>
                        ))}
                        <div className="customer-quantity-control">
                          <button type="button" onClick={() => cambiarCantidad(item.idLocal, -1)} aria-label={`Quitar una unidad de ${item.nombre_producto}`}>
                            <i className="bi bi-dash"></i>
                          </button>
                          <span>{item.cantidad}</span>
                          <button
                            type="button"
                            onClick={() => cambiarCantidad(item.idLocal, 1)}
                            disabled={item.cantidad >= item.stock}
                            aria-label={`Agregar una unidad de ${item.nombre_producto}`}
                          >
                            <i className="bi bi-plus"></i>
                          </button>
                        </div>
                      </div>
                      <div className="customer-cart-item-price">
                        <strong>{formatoPesos.format(item.precio * item.cantidad)}</strong>
                        <button
                          type="button"
                          className="customer-remove-item"
                          onClick={() => setCarrito((actual) => actual.filter((linea) => linea.idLocal !== item.idLocal))}
                          aria-label={`Quitar ${item.nombre_producto} del carrito`}
                        >
                          <i className="bi bi-trash3"></i>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                <form className="customer-checkout-form" onSubmit={confirmarPedido}>
                  <div className="customer-shipping-hint">
                    <i className="bi bi-truck"></i>
                    <span>Envío fijo a domicilio</span>
                    <strong>{formatoPesos.format(COSTO_ENVIO)}</strong>
                  </div>
                  <label htmlFor="direccion-entrega">Dirección de entrega</label>
                  <textarea
                    id="direccion-entrega"
                    maxLength="255"
                    rows="2"
                    placeholder="Calle, número, barrio y ciudad"
                    value={direccion}
                    onChange={(evento) => setDireccion(evento.target.value)}
                    required
                  />
                  <label htmlFor="metodo-pago">¿Cómo prefieres pagar?</label>
                  <select
                    id="metodo-pago"
                    value={metodoPago}
                    onChange={(evento) => {
                      setMetodoPago(evento.target.value);
                      if (evento.target.value === 'efectivo') setReferenciaPago('');
                    }}
                  >
                    <option value="efectivo">Efectivo contra entrega</option>
                    <option value="transferencia">Transferencia (confirmación manual)</option>
                    <option value="tarjeta">Tarjeta (confirmación externa)</option>
                  </select>
                  {metodoPago !== 'efectivo' && (
                    <div className="customer-payment-reference">
                      <label htmlFor="referencia-pago">Referencia del pago</label>
                      <input
                        id="referencia-pago"
                        type="text"
                        maxLength="120"
                        placeholder="Opcional: número de transacción"
                        value={referenciaPago}
                        onChange={(evento) => setReferenciaPago(evento.target.value)}
                      />
                    </div>
                  )}
                  <div className="customer-cart-totals">
                    <div><span>Productos</span><span>{formatoPesos.format(totalCarrito)}</span></div>
                    <div><span>Envío</span><span>{formatoPesos.format(COSTO_ENVIO)}</span></div>
                    <div className="customer-cart-total"><strong>Total</strong><strong>{formatoPesos.format(totalCarrito + COSTO_ENVIO)}</strong></div>
                  </div>
                  <p className="customer-payment-disclaimer">
                    No se cobra en línea. Acuerda el pago por transferencia o tarjeta con Dulce Capricho y registra su
                    referencia; administración lo verificará. El efectivo se confirma al entregar.
                  </p>
                  <button type="submit" className="store-primary-button customer-checkout-button" disabled={comprando}>
                    {comprando ? 'Preparando tu pedido...' : 'Confirmar pedido'}
                    {!comprando && <i className="bi bi-arrow-right"></i>}
                  </button>
                </form>
              </>
            )}
          </aside>
        </div>
      )}

      {productoSeleccionado && (
        <div className="customer-modal-layer">
          <button
            type="button"
            className="customer-modal-backdrop"
            aria-label="Cerrar personalización"
            onClick={() => setProductoSeleccionado(null)}
          ></button>
          <section className="customer-product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
            <div className="customer-modal-header">
              <div className="customer-modal-product-icon"><i className="bi bi-cake2-fill"></i></div>
              <div>
                <span className="eyebrow"><span></span> PREPARADO PARA TI</span>
                <h2 id="product-modal-title">{productoSeleccionado.nombre_producto}</h2>
              </div>
              <button type="button" className="customer-drawer-close" onClick={() => setProductoSeleccionado(null)} aria-label="Cerrar">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            {productoSeleccionado.descripcion && <p className="customer-modal-description">{productoSeleccionado.descripcion}</p>}
            <form onSubmit={agregarAlCarrito}>
              <div className="customer-custom-fields">
                {CAMPOS_PERSONALIZACION.map(([campo, etiqueta, maxLength]) => (
                  <CampoPersonalizacion
                    key={campo}
                    campo={campo}
                    etiqueta={etiqueta}
                    maxLength={maxLength}
                    valor={personalizacion[campo]}
                    onChange={(valor) => setPersonalizacion((anterior) => ({ ...anterior, [campo]: valor }))}
                    producto={productoSeleccionado}
                    toppings={toppings}
                  />
                ))}
              </div>
              <div className="customer-modal-footer">
                <div className="customer-modal-quantity">
                  <span>Cantidad</span>
                  <div className="customer-quantity-control">
                    <button type="button" onClick={() => setCantidad((actual) => Math.max(1, Number(actual) - 1))} aria-label="Disminuir cantidad">
                      <i className="bi bi-dash"></i>
                    </button>
                    <input
                      aria-label="Cantidad"
                      type="number"
                      min="1"
                      max={productoSeleccionado.stock}
                      value={cantidad}
                      onChange={(evento) => setCantidad(evento.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setCantidad((actual) => Math.min(productoSeleccionado.stock, Number(actual) + 1))}
                      disabled={Number(cantidad) >= productoSeleccionado.stock}
                      aria-label="Aumentar cantidad"
                    >
                      <i className="bi bi-plus"></i>
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  className="store-primary-button"
                  disabled={!Number.isInteger(Number(cantidad)) || Number(cantidad) < 1 || Number(cantidad) > productoSeleccionado.stock}
                >
                  Agregar · {formatoPesos.format((Number(productoSeleccionado.precio) + precioTopping(toppings, personalizacion.topping)) * (Number(cantidad) || 0))}
                  <i className="bi bi-bag-plus"></i>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {(detalle || cargandoDetalle) && (
        <div className="customer-modal-layer">
          <button type="button" className="customer-modal-backdrop" onClick={() => setDetalle(null)} aria-label="Cerrar detalle"></button>
          <section className="customer-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
            <div className="customer-modal-header">
              <div>
                <span className="eyebrow"><span></span> DETALLE DE COMPRA</span>
                <h2 id="order-modal-title">{detalle ? `Pedido #${detalle.pedido.id_pedido}` : 'Cargando pedido...'}</h2>
              </div>
              <button type="button" className="customer-drawer-close" onClick={() => setDetalle(null)} aria-label="Cerrar">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            {cargandoDetalle && <div className="catalog-message"><span className="store-spinner"></span>Cargando detalle...</div>}
            {detalle && (
              <>
                <div className="customer-detail-status">
                  <EstadoPedido estado={detalle.pedido.estado} />
                  <span>{formatoFecha(detalle.pedido.fecha_pedido)}</span>
                </div>
                <div className="customer-detail-address">
                  <i className="bi bi-geo-alt"></i>
                  <div><small>Dirección de entrega</small><strong>{detalle.pedido.direccion_entrega}</strong></div>
                </div>
                <div className="customer-detail-items">
                  {detalle.items.map((item) => (
                    <article key={item.id_detalle_carrito}>
                      <div>
                        <strong>{item.cantidad} × {item.nombre_producto}</strong>
                        {CAMPOS_PERSONALIZACION.filter(([campo]) => item[campo]).map(([campo, etiqueta]) => (
                          <small key={campo}>{etiqueta}: {item[campo]}</small>
                        ))}
                      </div>
                      <span>{formatoPesos.format(item.subtotal)}</span>
                    </article>
                  ))}
                </div>
                <div className="customer-cart-totals">
                  <div>
                    <span>Productos</span>
                    <span>{formatoPesos.format(detalle.items.reduce((suma, item) => suma + item.subtotal, 0))}</span>
                  </div>
                  <div><span>Envío</span><span>{formatoPesos.format(detalle.pedido.costo_envio)}</span></div>
                  <div className="customer-cart-total"><strong>Total</strong><strong>{formatoPesos.format(detalle.pedido.total)}</strong></div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
