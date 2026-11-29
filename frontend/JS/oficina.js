//Pagina Gestion de citas de la oficina (oficina.html)
//Usa urlUsuario, urlCita, textoEstado y formatearFecha, que estan en index.js

//Botones del formulario de confirmar o rechazar
const buttonConfirmarCitaOficina = document.getElementById("confirmarCitaOficina");
buttonConfirmarCitaOficina.addEventListener("click", (event) => {
    confirmarCitaOficina();
});

const buttonRechazarCitaOficina = document.getElementById("rechazarCitaOficina");
buttonRechazarCitaOficina.addEventListener("click", (event) => {
    rechazarCitaOficina();
});

//Desplegable de la cita. El evento "change" salta cuando se elige otra opcion
const selectCitaGestionar = document.getElementById("citaGestionar");
selectCitaGestionar.addEventListener("change", (event) => {
    elegirCitaOficina();
});

//Aqui se guardan las citas que devuelve el servidor,
//para saber que mecanico tiene la cita que se elige en el desplegable
let listaCitasOficina = [];

//Nada mas cargar se piden las citas y los mecanicos al servidor
cargarCitasOficina();
cargarMecanicos();

//Todas las citas
//Pide todas las citas del taller, rellena la tabla y el desplegable de las que se pueden gestionar
function cargarCitasOficina() {
    let request = {};
    request.action = "citasOficina";
    request.data = [];

    fetch(urlCita, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);

        if (data.success) {
            listaCitasOficina = data.data;
            let filas = "";
            let opciones = '<option value="">Elige una cita</option>';
            let gestionables = 0;

            for (let i = 0; i < listaCitasOficina.length; i++) {
                const cita = listaCitasOficina[i];
                const cliente = cita.nombre_cliente + " " + cita.apellidos_cliente;
                const vehiculo = cita.matricula + " - " + cita.marca + " " + cita.modelo;

                //Si todavia no tiene mecanico, en la tabla se pone "Sin asignar"
                let mecanico = "Sin asignar";
                if (cita.nombre_mecanico != null) {
                    mecanico = cita.nombre_mecanico;
                }

                filas = filas + "<tr>" +
                    "<td>" + formatearFecha(cita.fecha_cita) + "</td>" +
                    "<td>" + cliente + "<br>" + cita.telefono + "</td>" +
                    "<td>" + vehiculo + "</td>" +
                    '<td class="celdaMotivo">' + cita.motivo + "</td>" +
                    "<td>" + mecanico + "</td>" +
                    '<td><span class="etiqueta">' + textoEstado(cita.estado) + "</span></td>" +
                    "</tr>";

                //Solo se pueden confirmar o rechazar las que el taller todavia no ha empezado
                if (cita.estado == "pendiente" || cita.estado == "confirmada") {
                    opciones = opciones + '<option value="' + cita.id_cita + '">' +
                        formatearFecha(cita.fecha_cita) + " - " + cliente + " - " + vehiculo +
                        " (" + textoEstado(cita.estado) + ")</option>";
                    gestionables = gestionables + 1;
                }
            }

            if (listaCitasOficina.length == 0) {
                filas = '<tr><td colspan="6">Todavía no hay ninguna cita</td></tr>';
            }
            if (gestionables == 0) {
                opciones = '<option value="">No hay citas pendientes ni confirmadas</option>';
            }

            document.getElementById("tablaCitasOficina").innerHTML = filas;
            document.getElementById("citaGestionar").innerHTML = opciones;
        } else {
            document.getElementById("mensaje").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Mecanicos
//Rellena el desplegable con los mecanicos activos del taller
function cargarMecanicos() {
    let request = {};
    request.action = "listarMecanicos";
    request.data = [];

    fetch(urlUsuario, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);

        if (data.success) {
            const mecanicos = data.data;

            if (mecanicos.length == 0) {
                document.getElementById("mecanicoCita").innerHTML = '<option value="">No hay mecánicos dados de alta</option>';
                return;
            }

            //El value de cada opcion es el id_usuario del mecanico, que es lo que necesita el servidor
            let opciones = '<option value="">Elige un mecánico</option>';
            for (let i = 0; i < mecanicos.length; i++) {
                const mecanico = mecanicos[i];
                opciones = opciones + '<option value="' + mecanico.id_usuario + '">' +
                    mecanico.nombre + " " + mecanico.apellidos + "</option>";
            }
            document.getElementById("mecanicoCita").innerHTML = opciones;
        } else {
            document.getElementById("mensaje").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Al elegir una cita, si ya tiene mecanico se marca en su desplegable
function elegirCitaOficina() {
    const id_cita = document.getElementById("citaGestionar").value;
    document.getElementById("mecanicoCita").value = "";
    document.getElementById("mensaje").textContent = "";

    for (let i = 0; i < listaCitasOficina.length; i++) {
        const cita = listaCitasOficina[i];
        if (cita.id_cita == id_cita && cita.id_mecanico != null) {
            document.getElementById("mecanicoCita").value = cita.id_mecanico;
        }
    }
}

//Confirmar cita
//Confirma la cita elegida y le asigna el mecanico elegido
function confirmarCitaOficina() {
    console.log("Pulsado botón confirmar cita");

    let cita = {};
    cita.id_cita = document.getElementById("citaGestionar").value;
    cita.id_mecanico = document.getElementById("mecanicoCita").value;

    //Comprobamos que no falte nada antes de enviar
    if (cita.id_cita == "" || cita.id_mecanico == "") {
        document.getElementById("mensaje").textContent = "Elige la cita y el mecánico";
        return;
    }

    let request = {};
    request.action = "confirmarCita";
    request.data = [cita];

    fetch(urlCita, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensaje").textContent = data.msg;

        //Si se ha confirmado se vuelve a pedir la lista para que salga el nuevo estado y el mecanico
        if (data.success) {
            document.getElementById("mecanicoCita").value = "";
            cargarCitasOficina();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Rechazar cita
//Cancela la cita elegida (por ejemplo, si el taller no puede atenderla ese dia)
function rechazarCitaOficina() {
    console.log("Pulsado botón rechazar cita");

    const id_cita = document.getElementById("citaGestionar").value;
    if (id_cita == "") {
        document.getElementById("mensaje").textContent = "Elige primero la cita que quieres rechazar";
        return;
    }

    let request = {};
    request.action = "rechazarCita";
    request.data = [{
        id_cita: id_cita
    }];

    fetch(urlCita, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensaje").textContent = data.msg;

        //Si se ha rechazado se vuelve a pedir la lista para que salga como cancelada
        if (data.success) {
            document.getElementById("mecanicoCita").value = "";
            cargarCitasOficina();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}
