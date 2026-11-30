//Codigo comun que usan todas las paginas. Se carga ANTES que el js de cada pagina

//URL de cada servicio web. Son relativas a la pagina HTML (carpeta frontend), no a este archivo,
//asi funciona da igual en que ruta de localhost tengas el proyecto
const urlUsuario = "../backend/modelo/SW/sw.usuario.php";
const urlVehiculo = "../backend/modelo/SW/sw.vehiculo.php";
const urlCita = "../backend/modelo/SW/sw.cita.php";
const urlManoObra = "../backend/modelo/SW/sw.manoObra.php";
const urlRepuesto = "../backend/modelo/SW/sw.repuesto.php";
const urlFactura = "../backend/modelo/SW/sw.factura.php";

//El boton de cerrar sesion esta en el menu de todas las paginas del area de cliente
const buttonCerrarSesion = document.getElementById("cerrarSesion");
if (buttonCerrarSesion) {
    buttonCerrarSesion.addEventListener("click", (event) => {
        cerrarSesion();
    });
}

//Si estamos en el area de cliente (tiene el boton de cerrar sesion),
//nada mas cargar se comprueba que hay una sesion iniciada
if (buttonCerrarSesion) {
    comprobarSesion();
}

//Comprobar sesion
//Se pregunta al servidor quien ha iniciado sesion. Si no hay nadie, se vuelve al login
function comprobarSesion() {
    let request = {};
    request.action = "sesion";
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
            const usuarioLogueado = data.data[0];
            //Se pone el nombre de quien ha entrado en lugar del de ejemplo
            document.getElementById("nombreUsuario").textContent = usuarioLogueado.nombre;
            //El saludo "Hola, ..." solo esta en el Resumen (cliente.html)
            const saludo = document.getElementById("saludo");
            if (saludo) {
                saludo.textContent = "Hola, " + usuarioLogueado.nombre;
            }
        } else {
            window.location.href = "index.html";
        }
    })
    .catch(function (error) {
        console.error(error);
    });
}

//Cerrar sesion
function cerrarSesion() {
    console.log("Pulsado botón cerrar sesión");

    let request = {};
    request.action = "logout";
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
        window.location.href = "index.html";
    })
    .catch(function (error) {
        console.error(error);
    });
}

//El estado se guarda como "en_reparacion", "pendiente"... Aqui se pasa a un texto para mostrarlo
//Lo usan Mis citas y el Resumen
function textoEstado(estado) {
    if (estado == "pendiente") {
        return "Pendiente";
    }
    if (estado == "confirmada") {
        return "Confirmada";
    }
    if (estado == "en_reparacion") {
        return "En reparación";
    }
    if (estado == "finalizada") {
        return "Finalizada";
    }
    if (estado == "facturada") {
        return "Facturada";
    }
    if (estado == "cancelada") {
        return "Cancelada";
    }
    return estado;
}

//La fecha llega como "2026-12-02 10:30:00" y se muestra como "02/12/2026 10:30".
//substring(inicio, fin) coge el trozo del texto entre esas dos posiciones
//Lo usan Mis citas y el Resumen
function formatearFecha(fecha) {
    const anio = fecha.substring(0, 4);
    const mes = fecha.substring(5, 7);
    const dia = fecha.substring(8, 10);
    const hora = fecha.substring(11, 16);
    return dia + "/" + mes + "/" + anio + " " + hora;
}

//los importes llegan como texto "123.4", con esto salen como "123.40 €"
//toFixed(2) deja siempre 2 decimales. lo uso en las facturas y en el resumen
function formatearEuros(importe) {
    return Number(importe).toFixed(2) + " €";
}

//igual que textoEstado pero para el estado de la factura
function textoEstadoFactura(estado) {
    if (estado == "pendiente") {
        return "Pendiente de pago";
    }
    if (estado == "pagada") {
        return "Pagada";
    }
    if (estado == "anulada") {
        return "Anulada";
    }
    return estado;
}

//Monta el html del desglose de una factura (lo que devuelve detalleFactura)
//esta aqui pq lo usan Mis facturas del cliente y las facturas de oficina, asi no lo repito
function htmlDetalleFactura(detalle) {
    const factura = detalle.factura;
    const horas = detalle.horas;
    const repuestos = detalle.repuestos;

    let html = "<h3>Factura " + factura.numero + "</h3>" +
        '<p class="textoGris">Emitida el ' + formatearFecha(factura.fecha_emision) + "</p>" +
        '<span class="etiqueta">' + textoEstadoFactura(factura.estado) + "</span>";

    //tabla de mano de obra
    html = html + "<h4>Mano de obra</h4>" +
        '<div class="cajaTabla"><table class="tablaDatos"><thead><tr>' +
        "<th>Trabajo</th><th>Horas</th><th>Precio/hora</th><th>Importe</th>" +
        "</tr></thead><tbody>";
    for (let i = 0; i < horas.length; i++) {
        const linea = horas[i];
        html = html + "<tr>" +
            '<td class="celdaMotivo">' + linea.descripcion + "</td>" +
            "<td>" + linea.horas + "</td>" +
            "<td>" + formatearEuros(linea.precio_hora) + "</td>" +
            "<td>" + formatearEuros(linea.horas * linea.precio_hora) + "</td>" +
            "</tr>";
    }
    if (horas.length == 0) {
        html = html + '<tr><td colspan="4">Sin mano de obra</td></tr>';
    }
    html = html + "</tbody></table></div>";

    //tabla de repuestos, igual que la de arriba
    html = html + "<h4>Repuestos</h4>" +
        '<div class="cajaTabla"><table class="tablaDatos"><thead><tr>' +
        "<th>Pieza</th><th>Cantidad</th><th>Precio</th><th>Importe</th>" +
        "</tr></thead><tbody>";
    for (let i = 0; i < repuestos.length; i++) {
        const linea = repuestos[i];
        html = html + "<tr>" +
            '<td class="celdaMotivo">' + linea.descripcion + "</td>" +
            "<td>" + linea.cantidad + "</td>" +
            "<td>" + formatearEuros(linea.precio_unitario) + "</td>" +
            "<td>" + formatearEuros(linea.cantidad * linea.precio_unitario) + "</td>" +
            "</tr>";
    }
    if (repuestos.length == 0) {
        html = html + '<tr><td colspan="4">Sin repuestos</td></tr>';
    }
    html = html + "</tbody></table></div>";

    //los totales los cojo de la factura (los calcula el servidor), no los sumo aqui
    html = html + '<div class="totalesFactura">' +
        "<p>Mano de obra: " + formatearEuros(factura.total_mano_obra) + "</p>" +
        "<p>Repuestos: " + formatearEuros(factura.total_repuestos) + "</p>" +
        "<p>Subtotal: " + formatearEuros(factura.subtotal) + "</p>" +
        "<p>IVA (" + Number(factura.iva_porcentaje) + "%): " + formatearEuros(factura.iva_importe) + "</p>" +
        '<p class="totalFinal">Total: ' + formatearEuros(factura.total) + "</p>" +
        "</div>";

    return html;
}

/* Respuesta
{
    data: [{}, {}],
    success: true/false,
    msg: "",
    error: [{msg: , errro:}, {}...]
}

// Envío
{
    action: login/registro/sesion/logout/pedirCita/misCitas/cancelarCita/misVehiculos/insertVehiculo/updateVehiculo/deleteVehiculo/
            generarFactura/facturasOficina/marcarPagada/misFacturas/detalleFactura,
    data: [{}],
    filters: {},
    page: ,
    offset: ,
}
*/