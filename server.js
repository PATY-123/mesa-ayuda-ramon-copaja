// =========================================================================
// SERVIDOR PRINCIPAL - MESA DE AYUDA IESTP "RAMÓN COPAJA"
// Responsable: Patricia Llanos Mamani
// =========================================================================

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const ticketRoutes = require('./src/routes/ticketRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Sirve los archivos HTML, CSS y JS del frontend

// Rutas de la API REST
app.use('/api/tickets', ticketRoutes);

// Ruta de bienvenida general
app.get('/', (req, res) => {
    res.json({ 
        mensaje: "API REST - Mesa de Ayuda IESTP Ramón Copaja",
        responsable: "Patricia Llanos Mamani",
        estado: "Activo"
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});