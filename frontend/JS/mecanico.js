//Pagina Mis trabajos del mecanico (mecanico.html)
//Usa urlCita, urlManoObra, urlRepuesto, textoEstado y formatearFecha, que estan en index.js

//Botones de la hoja de trabajo
const buttonEmpezarTrabajo = document.getElementById("empezarTrabajo");
buttonEmpezarTrabajo.addEventListener("click", (event) => {
    cambiarEstadoTrabajo("en_reparacion");
});

const buttonFinalizarTrabajo = document.getElementById("finalizarTrabajo");
buttonFinalizarTrabajo.addEventListener("click", (event) => {
    cambiarEstadoTrabajo("finalizada");
});

//Botones de apuntar horas, apuntar repuesto y borrar linea
const buttonImputarHoras = document.getElementById("imputarHoras");
buttonImputarHoras.addEventListener("click", (event) => {
    imputarHoras();
});

const buttonImputarRepuesto = document.getElementById("imputarRepuesto");
buttonImputarRepuesto.addEventListener("click", (event) => {
    imputarRepuesto();
});

const buttonBorrarLinea = document.getElementById("borrarLinea");
buttonBorrarLinea.addEventListener("click", (event) => {
    borrarLinea();
});

//Desplegable del trabajo. El evento "change" salta cuando se elige otra opcion
const selectTrabajo = document.getElementById("trabajoElegido");
selectTrabajo.addEventListener("change", (event) => {
    elegirTrabajo();
});

//Aqui se guardan los trabajos que devuelve el servidor,
//para saber el estado del trabajo que se elige en el desplegable
let listaTrabajos = [];

//Nada mas cargar se piden los trabajos al servidor
cargarTrabajos();

//Los precios llegan de la base de datos como texto ("45.00"). Number() los pasa a numero
//y toFixed(2) los deja con dos decimales: 67.5 -> "67.50 €"
function formatearPrecio(valor) {
    return Number(valor).toFixed(2) + " €";
}

//Borra los mensajes de los cuatro formularios
function limpiarMensajes() {
    document.getElementById("mensaje").textContent = "";
    document.getElementById("mensajeHoras").textContent = "";
    document.getElementById("mensajeRepuesto").textContent = "";
    document.getElementById("mensajeBorrar").textContent = "";
}

//Mis trabajos
//Pide al servidor las citas que oficina le ha asignado, rellena la tabla y el desplegable
function cargarTrabajos() {
    let request = {};
    request.action = "misTrabajos";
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
            listaTrabajos = data.data;
            //Se guarda el trabajo que estaba elegido para volver a dejarlo elegido al recargar
            const elegido = document.getElementById("trabajoElegido").value;
            let filas = "";
            let opciones = '<option value="">Elige un trabajo</option>';
            let activos = 0;

            for (let i = 0; i < listaTrabajos.length; i++) {
                const trabajo = listaTrabajos[i];
                const vehiculo = trabajo.matricula + " - " + trabajo.marca + " " + trabajo.modelo;

                filas = filas + "<tr>" +
                    "<td>" + formatearFecha(trabajo.fecha_cita) + "</td>" +
                    "<td>" + vehiculo + "</td>" +
                    '<td class="celdaMotivo">' + trabajo.motivo + "</td>" +
                    '<td><span class="etiqueta">' + textoEstado(trabajo.estado) + "</span></td>" +
                    "</tr>";

                //En el desplegable solo los que se pueden empezar o que estan en reparacion
                if (trabajo.estado == "confirmada" || trabajo.estado == "en_reparacion") {
                    opciones = opciones + '<option value="' + trabajo.id_cita + '">' +
                        formatearFecha(trabajo.fecha_cita) + " - " + vehiculo +
                        " (" + textoEstado(trabajo.estado) + ")</option>";
                    activos = activos + 1;
                }
            }

            if (listaTrabajos.length == 0) {
                filas = '<tr><td colspan="4">Todavía no tienes trabajos asignados</td></tr>';
            }
            if (activos == 0) {
                opciones = '<option value="">No tienes trabajos pendientes</option>';
            }

            document.getElementById("tablaTrabajos").innerHTML = filas;
            document.getElementById("trabajoElegido").innerHTML = opciones;

            //Si el trabajo que estaba elegido sigue en la lista, se vuelve a elegir y se recarga su detalle.
            //Si no (por ejemplo, porque se acaba de finalizar), se vacia el detalle
            document.getElementById("trabajoElegido").value = elegido;
            if (document.getElementById("trabajoElegido").value != "") {
                cargarDetalle();
            } else {
                //Se elige "Elige un trabajo", si no el desplegable se quedaria en blanco
                document.getElementById("trabajoElegido").value = "";
                limpiarDetalle();
            }
        } else {
            document.getElementById("mensaje").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Al elegir otro trabajo en el desplegable se cargan sus horas y repuestos
function elegirTrabajo() {
    limpiarMensajes();

    if (document.getElementById("trabajoElegido").value == "") {
        limpiarDetalle();
        return;
    }
    cargarDetalle();
}

//Deja la tarjeta de horas y repuestos vacia
function limpiarDetalle() {
    document.getElementById("estadoTrabajo").textContent = "Elige un trabajo para ver lo que lleva apuntado";
    document.getElementById("tablaLineas").innerHTML = "";
    document.getElementById("totalTrabajo").textContent = "";
    document.getElementById("lineaBorrar").innerHTML = '<option value="">Elige primero un trabajo</option>';
}

//Detalle del trabajo
//Pide al servidor las horas y los repuestos que lleva apuntados el trabajo elegido
function cargarDetalle() {
    const id_cita = document.getElementById("trabajoElegido").value;

    //Se busca el trabajo elegido en la lista para mostrar su estado y su motivo
    for (let i = 0; i < listaTrabajos.length; i++) {
        const trabajo = listaTrabajos[i];
        if (trabajo.id_cita == id_cita) {
            document.getElementById("estadoTrabajo").textContent = "Estado: " + textoEstado(trabajo.estado) +
                ". Motivo: " + trabajo.motivo;
        }
    }

    let request = {};
    request.action = "detalleTrabajo";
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

        if (data.success) {
            //El servidor devuelve un solo objeto con las dos listas
            const horas = data.data[0].horas;
            const repuestos = data.data[0].repuestos;
            let filas = "";
            let opciones = '<option value="">Elige la línea que quieres borrar</option>';
            let total = 0;

            for (let i = 0; i < horas.length; i++) {
                const linea = horas[i];
                const importe = linea.horas * linea.precio_hora;
                total = total + importe;

                filas = filas + "<tr>" +
                    "<td>Mano de obra</td>" +
                    '<td class="celdaMotivo">' + linea.descripcion + "</td>" +
                    "<td>" + Number(linea.horas) + " h</td>" +
                    "<td>" + formatearPrecio(linea.precio_hora) + "</td>" +
                    "<td>" + formatearPrecio(importe) + "</td>" +
                    "</tr>";

                //El value lleva delante el tipo de linea, para saber si hay que borrar horas o un repuesto
                opciones = opciones + '<option value="horas-' + linea.id_mano_obra + '">Horas: ' +
                    linea.descripcion + " (" + Number(linea.horas) + " h)</option>";
            }

            for (let i = 0; i < repuestos.length; i++) {
                const linea = repuestos[i];
                const importe = linea.cantidad * linea.precio_unitario;
                total = total + importe;

                filas = filas + "<tr>" +
                    "<td>Repuesto</td>" +
                    '<td class="celdaMotivo">' + linea.descripcion + "</td>" +
                    "<td>" + linea.cantidad + "</td>" +
                    "<td>" + formatearPrecio(linea.precio_unitario) + "</td>" +
                    "<td>" + formatearPrecio(importe) + "</td>" +
                    "</tr>";

                opciones = opciones + '<option value="repuesto-' + linea.id_repuesto + '">Repuesto: ' +
                    linea.descripcion + " (x" + linea.cantidad + ")</option>";
            }

            if (horas.length == 0 && repuestos.length == 0) {
                filas = '<tr><td colspan="5">Todavía no has apuntado nada en este trabajo</td></tr>';
                opciones = '<option value="">No hay líneas que borrar</option>';
            }

            document.getElementById("tablaLineas").innerHTML = filas;
            document.getElementById("lineaBorrar").innerHTML = opciones;
            //El total sin IVA, el IVA lo pone la factura
            document.getElementById("totalTrabajo").textContent = "Total sin IVA: " + formatearPrecio(total);
        } else {
            document.getElementById("mensaje").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Empezar o finalizar la reparacion
//Los dos botones usan esta funcion: "en_reparacion" para empezar y "finalizada" para terminar
function cambiarEstadoTrabajo(estadoNuevo) {
    console.log("Pulsado botón cambiar estado a " + estadoNuevo);
    limpiarMensajes();

    const id_cita = document.getElementById("trabajoElegido").value;
    if (id_cita == "") {
        document.getElementById("mensaje").textContent = "Elige primero un trabajo";
        return;
    }

    let request = {};
    request.action = "cambiarEstadoTrabajo";
    request.data = [{
        id_cita: id_cita,
        estado: estadoNuevo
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

        //Si se ha cambiado se recarga la lista para que salga el nuevo estado
        if (data.success) {
            cargarTrabajos();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Apuntar horas
function imputarHoras() {
    console.log("Pulsado botón apuntar horas");
    limpiarMensajes();

    let linea = {};
    linea.id_cita = document.getElementById("trabajoElegido").value;
    linea.descripcion = document.getElementById("descripcionHoras").value;
    linea.horas = document.getElementById("horas").value;

    //Comprobamos que no falte nada antes de enviar.
    //Que el trabajo este en reparacion lo comprueba el servidor
    if (linea.id_cita == "") {
        document.getElementById("mensajeHoras").textContent = "Elige primero un trabajo en la hoja de trabajo";
        return;
    }
    if (linea.descripcion == "" || linea.horas == "") {
        document.getElementById("mensajeHoras").textContent = "Escribe el trabajo hecho y las horas";
        return;
    }

    let request = {};
    request.action = "imputarHoras";
    request.data = [linea];

    fetch(urlManoObra, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensajeHoras").textContent = data.msg;

        //Si se ha guardado se vacia el formulario y se recarga el detalle
        if (data.success) {
            document.getElementById("descripcionHoras").value = "";
            document.getElementById("horas").value = "";
            cargarDetalle();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Apuntar repuesto
function imputarRepuesto() {
    console.log("Pulsado botón apuntar repuesto");
    limpiarMensajes();

    let linea = {};
    linea.id_cita = document.getElementById("trabajoElegido").value;
    linea.descripcion = document.getElementById("descripcionRepuesto").value;
    linea.cantidad = document.getElementById("cantidad").value;
    linea.precio_unitario = document.getElementById("precioUnitario").value;

    if (linea.id_cita == "") {
        document.getElementById("mensajeRepuesto").textContent = "Elige primero un trabajo en la hoja de trabajo";
        return;
    }
    if (linea.descripcion == "" || linea.cantidad == "" || linea.precio_unitario == "") {
        document.getElementById("mensajeRepuesto").textContent = "Escribe la pieza, la cantidad y el precio";
        return;
    }

    let request = {};
    request.action = "imputarRepuesto";
    request.data = [linea];

    fetch(urlRepuesto, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensajeRepuesto").textContent = data.msg;

        if (data.success) {
            document.getElementById("descripcionRepuesto").value = "";
            document.getElementById("cantidad").value = "";
            document.getElementById("precioUnitario").value = "";
            cargarDetalle();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Borrar linea
//El value de la opcion es "horas-3" o "repuesto-5": el tipo de linea y su id
function borrarLinea() {
    console.log("Pulsado botón borrar línea");
    limpiarMensajes();

    const elegida = document.getElementById("lineaBorrar").value;
    if (elegida == "") {
        document.getElementById("mensajeBorrar").textContent = "Elige primero la línea que quieres borrar";
        return;
    }

    //split("-") separa el texto por el guion: "horas-3" -> ["horas", "3"]
    const partes = elegida.split("-");
    const tipo = partes[0];
    const id = partes[1];

    let request = {};
    let urlLinea = "";
    if (tipo == "horas") {
        request.action = "borrarHoras";
        request.data = [{
            id_mano_obra: id
        }];
        urlLinea = urlManoObra;
    } else {
        request.action = "borrarRepuesto";
        request.data = [{
            id_repuesto: id
        }];
        urlLinea = urlRepuesto;
    }

    fetch(urlLinea, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensajeBorrar").textContent = data.msg;

        if (data.success) {
            cargarDetalle();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}
