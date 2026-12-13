import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './page/LoginPage.jsx';
import ProtectedRoutes from './routes/ProtectedRoutes.jsx';
import DashboardLayout from './layout/DashboardLayout.jsx';
import DashboardHome from './page/DashboardHome.jsx';
import NotFoundPage from './page/NotFoundPage.jsx';
import ProductosPage from './page/ProductosPage.jsx';
import CategoriasPage from './page/CategoriasPage.jsx';
import PedidosPage from './page/PedidosPage.jsx';
import UsuariosPage from './page/UsuariosPage.jsx';
import ClientePage from './page/ClientePage.jsx';
import PedidosAsignadosPage from './page/PedidosAsignadosPage.jsx';
import LandingPage from './page/LandingPage.jsx';
import PqrsAdminPage from './page/PqrsAdminPage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { rutaInicialPorRol } from './utils/rutasPorRol.js';

function InicioPorRol() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <div className="text-center mt-5">Cargando...</div>;
  return usuario
    ? <Navigate to={rutaInicialPorRol(usuario.rol)} replace />
    : <LandingPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<InicioPorRol />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<LoginPage />} />

      <Route element={<ProtectedRoutes rolesPermitidos={['admin']} />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="productos" element={<ProductosPage />} />
          <Route path="categorias" element={<CategoriasPage />} />
          <Route path="pedidos" element={<PedidosPage />} />
          <Route path="pqrs" element={<PqrsAdminPage />} />
          <Route path="usuarios" element={<UsuariosPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoutes rolesPermitidos={['cliente']} />}>
        <Route path="/cliente" element={<ClientePage />} />
      </Route>

      <Route element={<ProtectedRoutes rolesPermitidos={['pastelero']} />}>
        <Route path="/pastelero" element={<DashboardLayout />}>
          <Route index element={<PedidosAsignadosPage rol="pastelero" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoutes rolesPermitidos={['repartidor']} />}>
        <Route path="/repartidor" element={<DashboardLayout />}>
          <Route index element={<PedidosAsignadosPage rol="repartidor" />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}