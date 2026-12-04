const router = require('express').Router();
const verificarToken = require('../middlewares/verificartoken');
const soloAdmin = require('../middlewares/soloAdmin');
const { listar, obtener, actualizar } = require('../controllers/pedidos.controller');

// Todas las rutas de aqui exigen token valido y rol admin
router.use(verificarToken, soloAdmin);

router.get('/', listar);
router.get('/:id', obtener);
router.patch('/:id', actualizar);

module.exports = router;
