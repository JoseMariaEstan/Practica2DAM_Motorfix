//Pagina Facturacion de oficina (facturasOficina.html)
//usa urlCita, urlFactura y las funciones de formatear de index.js

const buttonFacturar = document.getElementById("facturar");
buttonFacturar.addEventListener("click", (event) => {
    facturarCita();
});

const buttonVerFacturaOficina = document.getElementById("verFacturaOficina");
buttonVerFacturaOficina.addEventListener("click", (event) => {
    verFacturaOficina();
});

const buttonMarcarPagada = document.getElementById("marcarPagada");
buttonMarcarPagada.addEventListener("click", (event) => {
    marcarPagada();
});

//al entrar cargo las citas para facturar y la lista de facturas
cargarCitasFacturar();
cargarFacturasOficina();

//Citas para facturar
//reutilizo la accion citasOficina y me quedo solo con las finalizadas
function cargarCitasFacturar() {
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
            const citas = data.data;
            let opciones = '<option value="">Elige una cita</option>';
            let finalizadas = 0;

            for (let i = 0; i < citas.length; i++) {
                const cita = citas[i];
                if (cita.estado == "finalizada") {
                    opciones = opciones + '<option value="' + cita.id_cita + '">' +
                        formatearFecha(cita.fecha_cita) + " - " + cita.nombre_cliente + " " + cita.apellidos_cliente +
                        " - " + cita.matricula + " - " + cita.motivo + "</option>";
                    finalizadas = finalizadas + 1;
                }
            }

            if (finalizadas == 0) {
                opciones = '<option value="">No hay citas finalizadas por facturar</option>';
            }
            document.getElementById("citaFacturar").innerHTML = opciones;
        } else {
            document.getElementById("mensajeFacturar").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Todas las facturas
//rellena la tabla y el desplegable de ver/cobrar
function cargarFacturasOficina() {
    let request = {};
    request.action = "facturasOficina";
    request.data = [];

    fetch(urlFactura, {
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
            const facturas = data.data;
            let filas = "";
            let opciones = '<option value="">Elige una factura</option>';

            for (let i = 0; i < facturas.length; i++) {
                const factura = facturas[i];
                const vehiculo = factura.matricula + " - " + factura.marca + " " + factura.modelo;

                filas = filas + "<tr>" +
                    "<td>" + factura.numero + "</td>" +
                    "<td>" + formatearFecha(factura.fecha_emision) + "</td>" +
                    "<td>" + vehiculo + "</td>" +
                    "<td>" + formatearEuros(factura.total) + "</td>" +
                    '<td><span class="etiqueta">' + textoEstadoFactura(factura.estado) + "</span></td>" +
                    "</tr>";

                opciones = opciones + '<option value="' + factura.id_factura + '">' +
                    factura.numero + " - " + vehiculo + " (" + textoEstadoFactura(factura.estado) + ")</option>";
            }

            if (facturas.length == 0) {
                filas = '<tr><td colspan="5">Todavía no hay ninguna factura</td></tr>';
                opciones = '<option value="">No hay facturas</option>';
            }

            document.getElementById("tablaFacturasOficina").innerHTML = filas;
            document.getElementById("facturaGestionar").innerHTML = opciones;
        } else {
            document.getElementById("mensajeFactura").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Facturar
//genera la factura de la cita elegida. los importes los calcula el servidor
function facturarCita() {
    console.log("Pulsado botón facturar");

    const id_cita = document.getElementById("citaFacturar").value;
    if (id_cita == "") {
        document.getElementById("mensajeFacturar").textContent = "Elige la cita que quieres facturar";
        return;
    }

    let request = {};
    request.action = "generarFactura";
    request.data = [{
        id_cita: id_cita
    }];

    fetch(urlFactura, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensajeFacturar").textContent = data.msg;

        //si ha ido bien recargo las dos cosas: la cita ya no sale y la factura nueva si
        if (data.success) {
            cargarCitasFacturar();
            cargarFacturasOficina();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Ver factura
//igual que en Mis facturas del cliente
function verFacturaOficina() {
    console.log("Pulsado botón ver factura");

    const id_factura = document.getElementById("facturaGestionar").value;
    if (id_factura == "") {
        document.getElementById("mensajeFactura").textContent = "Elige primero una factura";
        return;
    }

    let request = {};
    request.action = "detalleFactura";
    request.data = [{
        id_factura: id_factura
    }];

    fetch(urlFactura, {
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
            document.getElementById("mensajeFactura").textContent = "";
            document.getElementById("detalleFactura").innerHTML = htmlDetalleFactura(data.data[0]);
        } else {
            document.getElementById("mensajeFactura").textContent = data.msg;
            document.getElementById("detalleFactura").innerHTML = "";
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Marcar como pagada
function marcarPagada() {
    console.log("Pulsado botón marcar pagada");

    const id_factura = document.getElementById("facturaGestionar").value;
    if (id_factura == "") {
        document.getElementById("mensajeFactura").textContent = "Elige primero una factura";
        return;
    }

    let request = {};
    request.action = "marcarPagada";
    request.data = [{
        id_factura: id_factura
    }];

    fetch(urlFactura, {
        method: "POST",
        body: JSON.stringify(request),
        headers: {
            "Content-Type": "application/json",
        },
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        document.getElementById("mensajeFactura").textContent = data.msg;

        if (data.success) {
            document.getElementById("detalleFactura").innerHTML = "";
            cargarFacturasOficina();
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}
