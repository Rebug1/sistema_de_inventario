
let vehiculos = [];

async function cargarDatos(){
    const response = await fetch('parqueadero.json');
    const data = await response.json();

    vehiculos = data.vehiculos;

    document.getElementById('espacios').textContent = data.espacios;
    actualizarTabla();
}

function actualizarTabla(){
    const tabla = document.getElementById('tablaVehiculos');
    tabla.innerHTML = '';

    document.getElementById('activos').textContent = vehiculos.length;

    vehiculos.forEach((v, index) => {
        tabla.innerHTML += `
        <tr>
            <td>${v.placa}</td>
            <td>${v.tipo}</td>
            <td>${v.horaEntrada}</td>
            <td>${v.estado}</td>
            <td>
                <button class="salir" onclick="retirarVehiculo(${index})">
                    Registrar Salida
                </button>
            </td>
        </tr>
        `;
    });
}

function registrarVehiculo(){
    const placa = document.getElementById('placa').value.trim();
    const tipo = document.getElementById('tipo').value;

    if(placa === ''){
        alert('Ingrese una placa');
        return;
    }

    const hora = new Date().toLocaleTimeString();

    vehiculos.push({
        placa,
        tipo,
        horaEntrada: hora,
        estado: 'Estacionado'
    });

    actualizarTabla();

    document.getElementById('placa').value = '';
}

function retirarVehiculo(index){
    const vehiculo = vehiculos[index];

    const horaSalida = new Date();
    const horaEntrada = new Date();

    let total = Math.floor(Math.random() * 20000) + 5000;

    alert(
        `Vehículo ${vehiculo.placa} retirado.\n` +
        `Total a pagar: $${total}`
    );

    vehiculos.splice(index, 1);
    actualizarTabla();
}

cargarDatos();
