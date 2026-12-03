/* ==========================================================================
   Lógica del Sistema de Gestión de Turnos (Frontend MVP v3)
   Autores: David Palacios, Dayana Ushiña, Gabriela Zambrano
   ========================================================================== */

const CLAVE_TURNOS = "clinica_uce_turnos_v3";
const CLAVE_CONTADOR = "clinica_uce_contador_v3";

// Datos iniciales alineados con las pantallas del prototipo en Figma
const TURNOS_INICIALES = [
    {
        id: 1,
        codigo: "M-001",
        cedula: "1718452310",
        nombre: "Daniela Gómez",
        area: "Medicina General",
        prioridad: false,
        estado: "LLAMADO",
        consultorio: "Consultorio 2",
        horaRegistro: "08:05"
    },
    {
        id: 2,
        codigo: "E-001",
        cedula: "1721034487",
        nombre: "José Herrera",
        area: "Enfermería",
        prioridad: false,
        estado: "LLAMADO",
        consultorio: "Consultorio 1",
        horaRegistro: "08:08"
    },
    {
        id: 3,
        codigo: "O-001",
        cedula: "1725601942",
        nombre: "Camila Silva",
        area: "Odontología",
        prioridad: false,
        estado: "LLAMADO",
        consultorio: "Consultorio 4",
        horaRegistro: "08:10"
    },
    {
        id: 4,
        codigo: "P-003",
        cedula: "1706321894",
        nombre: "Segundo Manuel Tipán",
        area: "Atención Prioritaria",
        prioridad: true,
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: "08:14"
    },
    {
        id: 5,
        codigo: "M-004",
        cedula: "1729841103",
        nombre: "Lucía Fernanda Paredes",
        area: "Medicina General",
        prioridad: false,
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: "08:17"
    },
    {
        id: 6,
        codigo: "O-002",
        cedula: "1719482210",
        nombre: "Carlos Andrés Mena",
        area: "Odontología",
        prioridad: false,
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: "08:20"
    },
    {
        id: 7,
        codigo: "E-005",
        cedula: "1724098812",
        nombre: "Mateo Sebastián Cárdenas",
        area: "Enfermería",
        prioridad: false,
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: "08:23"
    },
    {
        id: 8,
        codigo: "M-005",
        cedula: "1715003491",
        nombre: "Ana Belén Torres",
        area: "Medicina General",
        prioridad: false,
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: "08:26"
    }
];

function inicializarDatos() {
    if (!localStorage.getItem(CLAVE_TURNOS)) {
        localStorage.setItem(CLAVE_TURNOS, JSON.stringify(TURNOS_INICIALES));
        localStorage.setItem(CLAVE_CONTADOR, "5");
    }
}

function obtenerTurnos() {
    inicializarDatos();
    const datosGuardados = localStorage.getItem(CLAVE_TURNOS);
    if (!datosGuardados) {
        return [];
    }
    return JSON.parse(datosGuardados);
}

function guardarTurnos(listaTurnos) {
    localStorage.setItem(CLAVE_TURNOS, JSON.stringify(listaTurnos));
}

function generarCodigoArea(area, numero) {
    let letra = "M";
    if (area === "Odontología") letra = "O";
    if (area === "Enfermería") letra = "E";
    if (area === "Atención Prioritaria") letra = "P";

    const numeroFormateado = String(numero).padStart(3, "0");
    return letra + "-" + numeroFormateado;
}

function obtenerHoraActual() {
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, "0");
    const minutos = String(ahora.getMinutes()).padStart(2, "0");
    return horas + ":" + minutos;
}

// Ordena la cola poniendo primero a los adultos mayores o prioritarios
function obtenerColaEnEspera() {
    const turnos = obtenerTurnos();
    const enEspera = turnos.filter(function (t) {
        return t.estado === "EN_ESPERA";
    });

    enEspera.sort(function (a, b) {
        if (a.prioridad !== b.prioridad) {
            return a.prioridad ? -1 : 1;
        }
        return a.id - b.id;
    });

    return enEspera;
}

function registrarNuevoTurno(cedula, nombre, area, esPrioritario) {
    const turnos = obtenerTurnos();
    const cedulaLimpia = cedula.trim();
    const nombreLimpio = nombre.trim();

    if (cedulaLimpia.length < 6 || nombreLimpio.length < 3) {
        return { ok: false, mensaje: "Por favor ingrese una cédula y nombre válidos." };
    }

    // Evitamos registros repetidos si el paciente ya está en espera
    const yaRegistrado = turnos.find(function (t) {
        return t.cedula === cedulaLimpia && t.estado === "EN_ESPERA";
    });

    if (yaRegistrado) {
        return {
            ok: false,
            mensaje: "El paciente ya tiene el turno activo " + yaRegistrado.codigo + " en sala de espera."
        };
    }

    const contadorActual = parseInt(localStorage.getItem(CLAVE_CONTADOR) || "0", 10) + 1;
    localStorage.setItem(CLAVE_CONTADOR, String(contadorActual));

    const nuevoTurno = {
        id: contadorActual + 10,
        codigo: generarCodigoArea(area, contadorActual),
        cedula: cedulaLimpia,
        nombre: nombreLimpio,
        area: area,
        prioridad: Boolean(esPrioritario || area === "Atención Prioritaria"),
        estado: "EN_ESPERA",
        consultorio: "-",
        horaRegistro: obtenerHoraActual()
    };

    turnos.push(nuevoTurno);
    guardarTurnos(turnos);

    const cola = obtenerColaEnEspera();
    let personasAntes = 0;
    for (let i = 0; i < cola.length; i++) {
        if (cola[i].id === nuevoTurno.id) {
            personasAntes = i;
            break;
        }
    }

    return {
        ok: true,
        turno: nuevoTurno,
        personasAntes: personasAntes,
        minutosEstimados: (personasAntes + 1) * 4
    };
}

// Llamado seguro verificando que el turno siga en espera antes de asignarlo
function llamarSiguienteTurno(consultorio) {
    const cola = obtenerColaEnEspera();
    if (cola.length === 0) {
        return { ok: false, mensaje: "No hay pacientes en espera en este momento." };
    }

    const siguiente = cola[0];
    const turnos = obtenerTurnos();

    for (let i = 0; i < turnos.length; i++) {
        if (turnos[i].id === siguiente.id && turnos[i].estado === "EN_ESPERA") {
            turnos[i].estado = "LLAMADO";
            turnos[i].consultorio = consultorio;
            guardarTurnos(turnos);
            return { ok: true, turno: turnos[i] };
        }
    }

    return { ok: false, mensaje: "El turno ya fue tomado por otro consultorio. Intente otra vez." };
}

function finalizarTurno(idTurno) {
    const turnos = obtenerTurnos();
    for (let i = 0; i < turnos.length; i++) {
        if (turnos[i].id === idTurno) {
            turnos[i].estado = "ATENDIDO";
            break;
        }
    }
    guardarTurnos(turnos);
}

function reiniciarDemo() {
    localStorage.setItem(CLAVE_TURNOS, JSON.stringify(TURNOS_INICIALES));
    localStorage.setItem(CLAVE_CONTADOR, "5");
}

function suscribirCambios(callback) {
    window.addEventListener("storage", function (evento) {
        if (evento.key === CLAVE_TURNOS) {
            callback();
        }
    });
}
