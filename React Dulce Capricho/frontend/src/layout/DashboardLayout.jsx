import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar.jsx';
import Topbar from '../components/common/topbar.jsx';

// Esqueleto del panel: sidebar a la izquierda, barra superior y contenido
export default function DashboardLayout() {
  const location = useLocation();
  const [bienvenida, setBienvenida] = useState(location.state?.bienvenida || '');

  return (
    <div className="dashboard-shell">
      <Sidebar />
      <div className="dashboard-workspace">
        <Topbar />
        <main className="dashboard-main">
          {bienvenida && (
            <div className="role-welcome-banner" role="status">
              <i className="bi bi-stars"></i>
              <span>{bienvenida}</span>
              <button type="button" onClick={() => setBienvenida('')} aria-label="Cerrar bienvenida">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
          )}
          <Outlet />
        </main>
        <footer className="dashboard-footer">
          <span className="dashboard-footer-brand">
            <img className="brand-logo-image" src="/logo-dulce-capricho.png" alt="" />
            <span>Dulce Capricho</span>
          </span>
          <span>Un toque dulce en cada detalle <i className="bi bi-heart-fill"></i></span>
        </footer>
      </div>
    </div>
  );
}