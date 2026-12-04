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

    const formLogin = document.getElementById('formLogin');
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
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
                alert('No se pudo conectar con el servidor.');
            }
        });
    }

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            localStorage.removeItem('usuarioMesaAyuda');
            usuarioActual = null;
            const dashboardView = document.getElementById('dashboardView');
            const userSessionBox = document.getElementById('userSessionBox');
            const searchContainer = document.getElementById('searchContainer');
            const loginView = document.getElementById('loginView');

            if (dashboardView) dashboardView.classList.add('d-none');
            if (userSessionBox) {
                userSessionBox.classList.add('d-none');
                userSessionBox.classList.remove('d-flex');
            }
            if (searchContainer) searchContainer.classList.add('d-none');
            if (loginView) loginView.classList.remove('d-none');
            if (formLogin) formLogin.reset();
        });
    }

    const buscarTicket = document.getElementById('buscarTicket');
    if (buscarTicket) {
        buscarTicket.addEventListener('input', () => {
            renderizarTabla();
        });
    }

    const formTicket = document.getElementById('formTicket');
    if (formTicket) {
        formTicket.addEventListener('submit', async (e) => {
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
                    formTicket.reset();
                    const solicitanteInput = document.getElementById('solicitanteNombre');
                    if (solicitanteInput) solicitanteInput.value = usuarioActual.nombres;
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
    }

    const sesionGuardada = localStorage.getItem('usuarioMesaAyuda');
    if (sesionGuardada) {
        try {
            const parsed = JSON.parse(sesionGuardada);
            if (parsed && parsed.id_usuario && parsed.correo && parsed.nombres) {
                usuarioActual = parsed;
                mostrarDashboard();
            } else {
                localStorage.removeItem('usuarioMesaAyuda');
            }
        } catch (err) {
            localStorage.removeItem('usuarioMesaAyuda');
        }
    }
});

function mostrarDashboard() {
    const loginView = document.getElementById('loginView');
    const dashboardView = document.getElementById('dashboardView');
    const userBox = document.getElementById('userSessionBox');
    const searchContainer = document.getElementById('searchContainer');
    const topUserName = document.getElementById('topUserName');
    const topUserRole = document.getElementById('topUserRole');
    const resumenUsuario = document.getElementById('resumenUsuario');
    const solicitanteNombre = document.getElementById('solicitanteNombre');

    if (loginView) loginView.classList.add('d-none');
    if (dashboardView) dashboardView.classList.remove('d-none');

    if (userBox) {
        userBox.classList.remove('d-none');
        userBox.classList.add('d-flex');
    }
    if (searchContainer) searchContainer.classList.remove('d-none');
    if (topUserName) topUserName.textContent = usuarioActual.nombres;
    if (topUserRole) topUserRole.textContent = usuarioActual.rol || 'Usuario';
    if (resumenUsuario) {
        const alcance = usuarioActual.rol === 'Administrador' ? 'Vista Global Institucional' : 'Mis Tickets Registrados';
        resumenUsuario.textContent = `Resumen de actividades (${alcance}) — ${usuarioActual.nombres} (${usuarioActual.rol || 'Usuario'})`;
    }
    if (solicitanteNombre) solicitanteNombre.value = usuarioActual.nombres;

    cargarTickets();
}

function toggleSubmenu() {
    const sub = document.getElementById('ticketsSubmenu');
    if (sub) sub.classList.toggle('d-none');
}

function abrirModalTicket() {
    if (!usuarioActual) return;
    const solicitanteNombre = document.getElementById('solicitanteNombre');
    if (solicitanteNombre) solicitanteNombre.value = usuarioActual.nombres;
    if (modalTicketInstancia) modalTicketInstancia.show();
}

function filtrarEstado(estado) {
    filtroActual = estado;
    renderizarTabla();
}

function obtenerTicketsVisiblesPorRol(tickets) {
    if (!usuarioActual) return [];
    if (usuarioActual.rol === 'Administrador') {
        return tickets;
    }
    return tickets.filter(t => {
        if (t.id_usuario !== undefined && t.id_usuario !== null) {
            return Number(t.id_usuario) === Number(usuarioActual.id_usuario);
        }
        return (t.solicitante || '').trim().toLowerCase() === (usuarioActual.nombres || '').trim().toLowerCase();
    });
}

async function cargarTickets() {
    try {
        const response = await fetch('/api/tickets');
        const data = await response.json();
        todosLosTickets = obtenerTicketsVisiblesPorRol(Array.isArray(data) ? data : []);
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

    const kpiTotal = document.getElementById('kpiTotal');
    const kpiResolucion = document.getElementById('kpiResolucion');
    const kpiCriticos = document.getElementById('kpiCriticos');
    const badgePendientes = document.getElementById('badgePendientes');
    const badgeProceso = document.getElementById('badgeProceso');
    const badgeResueltos = document.getElementById('badgeResueltos');
    const legPend = document.getElementById('legPend');
    const legProc = document.getElementById('legProc');
    const legRes = document.getElementById('legRes');

    if (kpiTotal) kpiTotal.innerHTML = `${total} <span class="fs-6 text-success">↑</span>`;
    if (kpiResolucion) kpiResolucion.textContent = `${tasaResolucion}%`;
    if (kpiCriticos) kpiCriticos.textContent = criticosAltos;

    if (badgePendientes) badgePendientes.textContent = pendientes;
    if (badgeProceso) badgeProceso.textContent = enProceso;
    if (badgeResueltos) badgeResueltos.textContent = resueltos;

    if (legPend) legPend.textContent = pendientes;
    if (legProc) legProc.textContent = enProceso;
    if (legRes) legRes.textContent = resueltos;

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
    if (!tabla) return;

    const inputBuscar = document.getElementById('buscarTicket');
    const textoBusqueda = (inputBuscar ? inputBuscar.value : '').toLowerCase().trim();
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
        const mensajeVacio = usuarioActual && usuarioActual.rol === 'Administrador'
            ? 'No se encontraron tickets con ese criterio.'
            : 'Aún no tienes tickets registrados con ese criterio.';
        tabla.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">${mensajeVacio}</td></tr>`;
        return;
    }

    const esAdmin = usuarioActual && usuarioActual.rol === 'Administrador';

    filtrados.forEach(ticket => {
        const celdaEstado = esAdmin
            ? `<select class="form-select form-select-sm" style="width:125px;" onchange="cambiarEstado(${ticket.id}, this.value)"><option value="Pendiente" ${ticket.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option><option value="En Proceso" ${ticket.estado === 'En Proceso' ? 'selected' : ''}>En Proceso</option><option value="Resuelto" ${ticket.estado === 'Resuelto' ? 'selected' : ''}>Resuelto</option></select>`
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