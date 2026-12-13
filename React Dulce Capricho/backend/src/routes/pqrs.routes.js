const router = require('express').Router();
const verificarToken = require('../middlewares/verificartoken');
const soloRol = require('../middlewares/soloRol');
const {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  responder,
} = require('../controllers/pqrs.controller');

router.use(verificarToken, soloRol(['admin', 'cliente']));
router.get('/', listar);
router.get('/:id', obtener);
router.post('/', soloRol(['cliente']), crear);
router.put('/:id', soloRol(['cliente']), actualizar);
router.delete('/:id', soloRol(['cliente']), eliminar);
router.patch('/:id/respuesta', soloRol(['admin']), responder);

module.exports = router;
