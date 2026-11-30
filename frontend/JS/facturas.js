//Pagina Mis facturas del cliente (facturas.html)
//usa urlFactura, formatearFecha, formatearEuros, textoEstadoFactura y htmlDetalleFactura de index.js

const buttonVerFactura = document.getElementById("verFactura");
buttonVerFactura.addEventListener("click", (event) => {
    verFactura();
});

//al cargar la pagina pido las facturas
cargarFacturas();

//Mis facturas
//rellena la tabla y el desplegable para ver el detalle
function cargarFacturas() {
    let request = {};
    request.action = "misFacturas";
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
                    factura.numero + " - " + vehiculo + " - " + formatearEuros(factura.total) + "</option>";
            }

            if (facturas.length == 0) {
                filas = '<tr><td colspan="5">Todavía no tienes ninguna factura</td></tr>';
                opciones = '<option value="">No tienes facturas</option>';
            }

            document.getElementById("tablaFacturas").innerHTML = filas;
            document.getElementById("facturaVer").innerHTML = opciones;
        } else {
            document.getElementById("mensaje").textContent = data.msg;
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Ver factura
//pide el detalle de la factura elegida y lo pinta debajo del formulario
function verFactura() {
    console.log("Pulsado botón ver factura");

    const id_factura = document.getElementById("facturaVer").value;
    if (id_factura == "") {
        document.getElementById("mensaje").textContent = "Elige primero una factura";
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
            document.getElementById("mensaje").textContent = "";
            document.getElementById("detalleFactura").innerHTML = htmlDetalleFactura(data.data[0]);
        } else {
            document.getElementById("mensaje").textContent = data.msg;
            document.getElementById("detalleFactura").innerHTML = "";
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}
