const RUTAS_POR_ROL = {
  admin: '/dashboard',
  cliente: '/cliente',
  pastelero: '/pastelero',
  repartidor: '/repartidor',
};

export function rutaInicialPorRol(rol) {
  return RUTAS_POR_ROL[rol] || '/login';
}
