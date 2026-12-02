let usuarioActual = null;
let todosLosTickets = [];
let filtroActual = 'TODOS';
let graficoInstancia = null;
let modalTicketInstancia = null;

document.addEventListener('DOMContentLoaded', () => {
    const modalEl = document.getElementById('modalTicket');
    if (modalEl && window.bootstrap) {
        modalTicketInstancia = new bootstrap.Modal(modalEl);
    }

    const sesionGuardada = localStorage.getItem('usuarioMesaAyuda');
    if (sesionGuardada) {
        usuarioActual = JSON.parse(sesionGuardada);
        mostrarDashboard();
    }

    document.getElementById('formLogin').addEventListener('submit', async (e) => {
        e.preventDefault();
        const correo = document.getElementById('loginCorreo').value.trim();
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch('/api/tickets/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo, password })
            });
            const data = await response.json();
            if (response.ok) {
                usuarioActual = data.usuario;
                localStorage.setItem('usuarioMesaAyuda', JSON.stringify(usuarioActual));
                mostrarDashboard();
            } else {
                alert(data.error || 'Credenciales incorrectas.');
            }
        } catch (error) {
            console.error('Error en login:', error);
            alert('Error de conexión con el servidor.');
        }
    });

    document.getElementById('btnLogout').addEventListener('click', () => {
        localStorage.removeItem('usuarioMesaAyuda');
        usuarioActual = null;
        document.getElementById('dashboardView').classList.add('d-none');
        document.getElementById('userSessionBox').classList.add('d-none');
        document.getElementById('searchContainer').classList.add('d-none');
        document.getElementById('loginView').classList.remove('d-none');
        document.getElementById('formLogin').reset();
    });

    document.getElementById('buscarTicket').addEventListener('input', () => {
        renderizarTabla();
    });

    document.getElementById('formTicket').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!usuarioActual) return;

        const nuevoTicket = {
            id_usuario: usuarioActual.id_usuario,
            id_categoria: document.getElementById('id_categoria').value,
            id_prioridad: document.getElementById('id_prioridad').value,
            asunto: document.getElementById('asunto').value,
            descripcion: document.getElementById('descripcion').value
        };

        try {
            const response = await fetch('/api/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoTicket)
            });

            if (response.ok) {
                document.getElementById('formTicket').reset();
                document.getElementById('solicitanteNombre').value = usuarioActual.nombres;
                if (modalTicketInstancia) modalTicketInstancia.hide();
                await cargarTickets();
                alert('¡Ticket registrado con éxito!');
            } else {
                alert('No se pudo registrar el ticket.');
            }
        } catch (error) {
            console.error('Error al crear ticket:', error);
        }
    });
});

function mostrarDashboard() {
    document.getElementById('loginView').classList.add('d-none');
    document.getElementById('dashboardView').classList.remove('d-none');

    const userBox = document.getElementById('userSessionBox');
    userBox.classList.remove('d-none');
    userBox.classList.add('d-flex');

    document.getElementById('searchContainer').classList.remove('d-none');
    document.getElementById('topUserName').textContent = usuarioActual.nombres;
    document.getElementById('topUserRole').textContent = usuarioActual.rol || 'Usuario';
    document.getElementById('resumenUsuario').textContent = `Resumen de actividades — ${usuarioActual.nombres} (${usuarioActual.rol})`;
    document.getElementById('solicitanteNombre').value = usuarioActual.nombres;

    cargarTickets();
}

function toggleSubmenu() {
    const sub = document.getElementById('ticketsSubmenu');
    sub.classList.toggle('d-none');
}

function abrirModalTicket() {
    if (!usuarioActual) return;
    document.getElementById('solicitanteNombre').value = usuarioActual.nombres;
    if (modalTicketInstancia) modalTicketInstancia.show();
}

function filtrarEstado(estado) {
    filtroActual = estado;
    renderizarTabla();
}

async function cargarTickets() {
    try {
        const response = await fetch('/api/tickets');
        todosLosTickets = await response.json();
        actualizarMetricasYGrafico();
        renderizarTabla();
    } catch (error) {
        console.error('Error al cargar tickets:', error);
    }
}

function actualizarMetricasYGrafico() {
    const total = todosLosTickets.length;
    const pendientes = todosLosTickets.filter(t => t.estado === 'Pendiente').length;
    const enProceso = todosLosTickets.filter(t => t.estado === 'En Proceso').length;
    const resueltos = todosLosTickets.filter(t => t.estado === 'Resuelto').length;
    const criticosAltos = todosLosTickets.filter(t => parseInt(t.prioridad) >= 3).length;
    const tasaResolucion = total > 0 ? Math.round((resueltos / total) * 100) : 0;

    document.getElementById('kpiTotal').innerHTML = `${total} <span class="fs-6 text-success">↑</span>`;
    document.getElementById('kpiResolucion').textContent = `${tasaResolucion}%`;
    document.getElementById('kpiCriticos').textContent = criticosAltos;

    document.getElementById('badgePendientes').textContent = pendientes;
    document.getElementById('badgeProceso').textContent = enProceso;
    document.getElementById('badgeResueltos').textContent = resueltos;

    document.getElementById('legPend').textContent = pendientes;
    document.getElementById('legProc').textContent = enProceso;
    document.getElementById('legRes').textContent = resueltos;

    const ctx = document.getElementById('graficoCarga');
    if (ctx && window.Chart) {
        if (graficoInstancia) graficoInstancia.destroy();
        graficoInstancia = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Pendiente', 'En Proceso', 'Resuelto'],
                datasets: [{
                    data: [pendientes, enProceso, resueltos],
                    backgroundColor: ['#2563eb', '#f59e0b', '#10b981'],
                    borderWidth: 1
                }]
            },
            options: {
                plugins: { legend: { display: false } }
            }
        });
    }
}

function renderizarTabla() {
    const tabla = document.getElementById('tablaTickets');
    const textoBusqueda = (document.getElementById('buscarTicket').value || '').toLowerCase().trim();
    tabla.innerHTML = '';

    const filtrados = todosLosTickets.filter(t => {
        const coincideEstado = filtroActual === 'TODOS' || t.estado === filtroActual;
        const coincideTexto =
            !textoBusqueda ||
            String(t.id).includes(textoBusqueda) ||
            (t.asunto && t.asunto.toLowerCase().includes(textoBusqueda)) ||
            (t.solicitante && t.solicitante.toLowerCase().includes(textoBusqueda)) ||
            (t.tecnico_asignado && t.tecnico_asignado.toLowerCase().includes(textoBusqueda));
        return coincideEstado && coincideTexto;
    });

    if (filtrados.length === 0) {
        tabla.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">No se encontraron tickets con ese criterio.</td></tr>`;
        return;
    }

    const esAdmin = usuarioActual && usuarioActual.rol === 'Administrador';

    filtrados.forEach(ticket => {
        const celdaEstado = esAdmin
            ? `<select class="form-select form-select-sm" style="width:125px;" onchange="cambiarEstado(${ticket.id}, this.value)">
                    <option value="Pendiente" ${ticket.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="En Proceso" ${ticket.estado === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
                    <option value="Resuelto" ${ticket.estado === 'Resuelto' ? 'selected' : ''}>Resuelto</option>
               </select>`
            : `<span class="badge bg-light text-dark border">${ticket.estado}</span>`;

        const fila = `
            <tr>
                <td class="fw-semibold text-primary">T-${ticket.id}</td>
                <td><strong>${ticket.asunto}</strong></td>
                <td>${ticket.solicitante}</td>
                <td>${ticket.tecnico_asignado}</td>
                <td>${obtenerBadgePrioridad(ticket.prioridad)}</td>
                <td>${celdaEstado}</td>
            </tr>
        `;
        tabla.innerHTML += fila;
    });
}

async function cambiarEstado(idTicket, nuevoEstado) {
    try {
        const response = await fetch(`/api/tickets/${idTicket}/estado`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado: nuevoEstado })
        });
        if (response.ok) {
            await cargarTickets();
        }
    } catch (error) {
        console.error('Error al actualizar estado:', error);
    }
}

function obtenerBadgePrioridad(idPrioridad) {
    switch (parseInt(idPrioridad)) {
        case 4:
            return `<span class="badge-critico">Crítico</span>`;
        case 3:
            return `<span class="badge-alto">Alto</span>`;
        case 2:
            return `<span class="badge-normal">Medio</span>`;
        default:
            return `<span class="badge bg-secondary">Bajo</span>`;
    }
}