// Deja pasar solo a usuarios con rol admin (se usa despues de verificarToken)
function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== 'admin') {
    return res.status(403).json({ mensaje: 'Acceso solo para administradores' });
  }
  next();
}

module.exports = soloAdmin;