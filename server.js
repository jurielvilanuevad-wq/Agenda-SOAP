// server.js — Servidor SOAP de la Agenda de Contactos
const express = require('express');
const soap = require('soap');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();

// Habilitar CORS para todas las rutas del navegador
app.use(cors());

// Almacén en memoria
const contactos = [];

// Implementación del servicio SOAP
const servicioAgenda = {
    Agenda: {
        AgendaPort: {
            // Operación 1: Agregar Contacto
            AgregarContacto: async function(args) {
                // Validar que todos los campos lleguen con contenido
                if (!args.nombre || !args.apellidos || !args.telefono || !args.correo) {
                    throw {
                        Fault: {
                            faultcode: 'Client',
                            faultstring: 'Todos los campos son obligatorios: nombre, apellidos, teléfono y correo'
                        }
                    };
                }

                // Validar que el teléfono no esté ya registrado
                const existe = contactos.find(c => c.telefono === args.telefono);
                if (existe) {
                    throw {
                        Fault: {
                            faultcode: 'Client',
                            faultstring: 'Ya existe un contacto con el teléfono ' + args.telefono
                        }
                    };
                }

                // Agregar el contacto al arreglo como objeto válido
                contactos.push({
                    nombre: args.nombre,
                    apellidos: args.apellidos,
                    telefono: args.telefono,
                    correo: args.correo
                });

                console.log('Contacto agregado:', args.nombre, args.apellidos);

                // Devolver mensaje de confirmación
                return { resultado: 'Contacto agregado correctamente' };
            },

            // Operación 2: Obtener Contactos
            ObtenerContactos: async function(args) {
                console.log('Solicitud de lista de contactos. Total:', contactos.length);
                return { contactos: JSON.stringify(contactos) };
            },

            // Operación 3: Buscar Contacto
            BuscarContacto: async function(args) {
                if (!args.telefono) {
                    throw {
                        Fault: {
                            faultcode: 'Client',
                            faultstring: 'El campo teléfono es obligatorio para la búsqueda'
                        }
                    };
                }

                // Buscar por teléfono (sin acento interno en la propiedad)
                const contacto = contactos.find(c => c.telefono === args.telefono);

                if (!contacto) {
                    throw {
                        Fault: {
                            faultcode: 'Client',
                            faultstring: 'No se encontró ningún contacto con el teléfono ' + args.telefono
                        }
                    };
                }

                console.log('Contacto encontrado:', contacto.nombre);

                // Devolver los cuatro campos correspondientes al WSDL
                return {
                    nombre: contacto.nombre,
                    apellidos: contacto.apellidos,
                    telefono: contacto.telefono,
                    correo: contacto.correo
                };
            }
        }
    }
};

// Inicio del servidor
async function iniciar() {
    const rutaWsdl = path.join(__dirname, 'wsdl', 'agenda.wsdl');
    const wsdl = fs.readFileSync(rutaWsdl, 'utf8');
    const PUERTO = 3000;

    app.listen(PUERTO, () => {
        console.log('Servidor corriendo en puerto', PUERTO);
        soap.listen(app, '/agenda', servicioAgenda, wsdl, () => {
            console.log('Servicio SOAP listo');
            console.log('WSDL: http://localhost:3000/agenda?wsdl');
        });
    });
}

iniciar();