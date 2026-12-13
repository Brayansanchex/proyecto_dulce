const router = require('express').Router();
const verificarToken = require('../middlewares/verificartoken');
const soloAdmin = require('../middlewares/soloAdmin');
const soloRol = require('../middlewares/soloRol');
const {
  listar,
  obtener,
  crear,
  actualizar,
  cancelar,
  actualizarPago,
  cambiarEstadoAsignado,
} = require('../controllers/pedidos.controller');

router.get('/', verificarToken, soloRol(['admin', 'cliente', 'pastelero', 'repartidor']), listar);
router.post('/', verificarToken, soloRol(['cliente']), crear);
router.get('/:id', verificarToken, soloRol(['admin', 'cliente', 'pastelero', 'repartidor']), obtener);
router.post('/:id/cancelar', verificarToken, soloRol(['cliente']), cancelar);
router.patch('/:id/pago', verificarToken, soloAdmin, actualizarPago);
router.patch('/:id', verificarToken, soloAdmin, actualizar);
router.patch('/:id/estado', verificarToken, soloRol(['pastelero', 'repartidor']), cambiarEstadoAsignado);

module.exports = router;
