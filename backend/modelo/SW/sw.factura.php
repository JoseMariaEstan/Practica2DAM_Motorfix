<?php
/* =====================================================================
   sw.factura.php - Servicio web de facturas
   oficina: generarFactura, facturasOficina, marcarPagada
   cliente: misFacturas
   los dos: detalleFactura (el cliente solo las suyas)
   lo comun (sesion, peticion, clases...) esta en sw.pagina.php
   ===================================================================== */
require_once __DIR__ . "/sw.pagina.php";

switch ($request["action"]) {
    case "generarFactura":
        //solo oficina (o admin) puede hacer facturas
        if (!$esOficina) {
            $success = false;
            $msg = "No tienes permiso para hacer esto";
            break;
        }

        $id_cita = $request["data"][0]["id_cita"];

        $citaA = new Cita($id_cita);
        $guardada = $citaA->obtenerCita();
        if (empty($guardada)) {
            $success = false;
            $msg = "Esa cita no existe";
            break;
        }
        //solo se factura cuando el mecanico la ha dado por terminada
        if ($guardada[0]["estado"] != "finalizada") {
            $success = false;
            $msg = "Solo se pueden facturar las citas finalizadas";
            break;
        }

        //el emisor es el de oficina que esta logueado, no lo mando desde el js
        $facturaA = new Factura(null, $id_cita, $_SESSION["id_usuario"]);

        //primero calculo los totales con las horas y repuestos q ha puesto el mecanico y luego la guardo
        if (!$facturaA->calcularTotales() || !$facturaA->insertFactura()) {
            $success = false;
            $msg = "No se pudo generar la factura (puede que esa cita ya tenga una)";
            break;
        }

        //la cita pasa a facturada para que no se pueda facturar otra vez
        $citaA = new Cita($id_cita, null, null, null, "facturada");
        $citaA->updateEstado();

        $data = $facturaA->obtenerFactura();
        $msg = "Factura " . $data[0]["numero"] . " generada correctamente";
        break;

    case "facturasOficina":
        //todas las facturas del taller para la tabla de oficina
        if (!$esOficina) {
            $success = false;
            $msg = "No tienes permiso para hacer esto";
            break;
        }

        $facturaA = new Factura();
        $resultado = $facturaA->obtenerTodas();
        if ($resultado === false) {
            $success = false;
            $msg = "Error al obtener las facturas";
        } else {
            $data = $resultado;
            $msg = "Facturas obtenidas correctamente";
        }
        break;

    case "marcarPagada":
        //cuando el cliente paga en el taller, oficina la marca como pagada
        if (!$esOficina) {
            $success = false;
            $msg = "No tienes permiso para hacer esto";
            break;
        }

        $id_factura = $request["data"][0]["id_factura"];
        $facturaA = new Factura($id_factura);
        $guardada = $facturaA->obtenerFactura();
        if (empty($guardada)) {
            $success = false;
            $msg = "Esa factura no existe";
            break;
        }
        if ($guardada[0]["estado"] != "pendiente") {
            $success = false;
            $msg = "Esa factura ya no esta pendiente";
            break;
        }

        $facturaA = new Factura($id_factura, null, null, "pagada");
        $success = $facturaA->updateEstado();
        $msg = $success ? "Factura " . $guardada[0]["numero"] . " marcada como pagada" : "No se pudo cambiar el estado";
        break;

    case "misFacturas":
        //el cliente solo ve las suyas, el id_cliente lo cojo de la sesion
        if (!isset($_SESSION["rol"]) || $_SESSION["rol"] != "cliente") {
            $success = false;
            $msg = "No tienes permiso para hacer esto";
            break;
        }

        $facturaA = new Factura();
        $resultado = $facturaA->obtenerPorCliente($_SESSION["id_cliente"]);
        if ($resultado === false) {
            $success = false;
            $msg = "Error al obtener las facturas";
        } else {
            $data = $resultado;
            $msg = "Facturas obtenidas correctamente";
        }
        break;

    case "detalleFactura":
        //devuelve la factura con el desglose de horas y repuestos
        //lo pueden usar el cliente (solo las suyas) y oficina (todas)
        if (!isset($_SESSION["rol"])) {
            $success = false;
            $msg = "Tienes que iniciar sesión";
            break;
        }

        $facturaA = new Factura($request["data"][0]["id_factura"]);
        $factura = $facturaA->obtenerFactura();
        if (empty($factura)) {
            $success = false;
            $msg = "Esa factura no existe";
            break;
        }

        $id_cita = $factura[0]["id_cita"];

        //si es cliente miro que el coche de la cita sea suyo (igual que en cancelarCita)
        if ($_SESSION["rol"] == "cliente") {
            $citaA = new Cita($id_cita);
            $cita = $citaA->obtenerCita();
            $vehiculoA = new Vehiculo($cita[0]["id_vehiculo"]);
            $vehiculo = $vehiculoA->obtenerVehiculo();
            if (empty($vehiculo) || $vehiculo[0]["id_cliente"] != $_SESSION["id_cliente"]) {
                $success = false;
                $msg = "Esa factura no es tuya";
                break;
            }
        } else if (!$esOficina) {
            $success = false;
            $msg = "No tienes permiso para hacer esto";
            break;
        }

        $manoObraA = new ManoObra(null, $id_cita);
        $repuestoA = new Repuesto(null, $id_cita);
        //mando un solo objeto con la factura y las dos listas, como en detalleTrabajo
        $data = [[
            "factura" => $factura[0],
            "horas" => $manoObraA->obtenerPorCita(),
            "repuestos" => $repuestoA->obtenerPorCita()
        ]];
        $msg = "Factura obtenida correctamente";
        break;

    default:
        $success = false;
        $msg = "Accion no reconocida";
        break;
}

//respuesta con el formato { data, success, msg }
enviarRespuesta($success, $msg, $data);
