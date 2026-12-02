const express = require('express');
const router = express.Router();
const {
    loginUsuario,
    obtenerTickets,
    crearTicket,
    actualizarEstado
} = require('../controllers/ticketController');

router.post('/login', loginUsuario);
router.get('/', obtenerTickets);
router.post('/', crearTicket);
router.put('/:id/estado', actualizarEstado);

module.exports = router;