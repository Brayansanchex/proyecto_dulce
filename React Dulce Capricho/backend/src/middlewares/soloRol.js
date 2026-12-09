function soloRol(rolesPermitidos) {
  return function verificarRol(req, res, next) {
    if (!rolesPermitidos.includes(req.usuario?.rol)) {
      return res.status(403).json({ mensaje: 'No tienes permisos para esta accion' });
    }
    next();
  };
}

module.exports = soloRol;
