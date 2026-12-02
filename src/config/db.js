// =========================================================================
// CONEXIÓN A POSTGRESQL / SUPABASE
// Responsable: Patricia Llanos Mamani - IESTP "Ramón Copaja"
// =========================================================================

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('connect', () => {
    console.log('¡Conexión exitosa a la Base de Datos de Supabase!');
});

module.exports = pool;