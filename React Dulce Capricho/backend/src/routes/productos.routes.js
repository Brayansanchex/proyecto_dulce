const router = require('express').Router();
const verificarToken = require('../middlewares/verificartoken');
const soloAdmin = require('../middlewares/soloAdmin');
const soloRol = require('../middlewares/soloRol');
const { listar, listarCatalogo, crear, actualizar, cambiarEstado } = require('../controllers/productos.controller');

router.get('/catalogo', listarCatalogo);
router.get('/', verificarToken, soloAdmin, listar);

router.post('/', verificarToken, soloAdmin, crear);
router.put('/:id', verificarToken, soloAdmin, actualizar);
router.patch('/:id/estado', verificarToken, soloAdmin, cambiarEstado);

module.exports = router;