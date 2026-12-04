const pool = require('../config/db');

// Iniciar sesión con correo, contraseña y rol desde PostgreSQL
const loginUsuario = async (req, res) => {
    try {
        const { correo, password } = req.body;
        const query = `
            SELECT
                u.id_usuario,
                u.nombres,
                u.correo,
                u.id_rol,
                r.nombre_rol AS rol
            FROM usuarios u
            LEFT JOIN roles r ON u.id_rol = r.id_rol
            WHERE u.correo = $1 AND u.password = $2
            LIMIT 1;
        `;
        const resultado = await pool.query(query, [correo, password]);

        if (resultado.rows.length === 0) {
            return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        }

        res.json({ usuario: resultado.rows[0] });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: error.message });
    }
};

// Obtener todos los tickets con solicitante y técnico asignado
const obtenerTickets = async (req, res) => {
    try {
        const query = `
            SELECT
                t.id_ticket AS id,
                t.id_usuario,
                t.asunto,
                t.descripcion,
                t.estado,
                u.nombres AS solicitante,
                COALESCE(tech.nombres, 'Prof. Daniel Calloticona Fernandez') AS tecnico_asignado,
                t.id_prioridad AS prioridad
            FROM tickets t
            LEFT JOIN usuarios u ON t.id_usuario = u.id_usuario
            LEFT JOIN usuarios tech ON t.id_tecnico = tech.id_usuario
            ORDER BY t.id_ticket DESC;
        `;
        const resultado = await pool.query(query);
        res.json(resultado.rows);
    } catch (error) {
        console.error('Error al obtener tickets:', error);
        res.status(500).json({ error: error.message });
    }
};

// Crear un nuevo ticket asignado a un técnico válido de la tabla tecnicos
const crearTicket = async (req, res) => {
    try {
        const { id_usuario, id_categoria, id_prioridad, asunto, descripcion } = req.body;
        const query = `
            INSERT INTO tickets (id_usuario, id_categoria, id_prioridad, asunto, descripcion, estado, id_tecnico)
            VALUES (
                $1,
                $2,
                $3,
                $4,
                $5,
                'Pendiente',
                (SELECT id_tecnico FROM tecnicos ORDER BY id_tecnico ASC LIMIT 1)
            )
            RETURNING *;
        `;
        const valores = [id_usuario, id_categoria, id_prioridad, asunto, descripcion];
        const resultado = await pool.query(query, valores);

        res.status(201).json(resultado.rows[0]);
    } catch (error) {
        console.error('Error al crear ticket:', error);
        res.status(500).json({ error: error.message });
    }
};

// Actualizar estado de un ticket (uso reservado al rol Administrador)
const actualizarEstado = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;
        const query = `
            UPDATE tickets
            SET estado = $1
            WHERE id_ticket = $2
            RETURNING *;
        `;
        const resultado = await pool.query(query, [estado, id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Ticket no encontrado.' });
        }

        res.json(resultado.rows[0]);
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    loginUsuario,
    obtenerTickets,
    crearTicket,
    actualizarEstado
};