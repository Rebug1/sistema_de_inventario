// ─── Configuración Supabase ───────────────────────────────────────────────────
const SUPABASE_URL = 'https://atrolyudkzqvtsoxikgx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cAeeaWcWCrlJ5RbwM6_FzQ__KOXMmL3';
const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── Referencias DOM ─────────────────────────────────────────────────────────
const btnAgregar   = document.getElementById("btnAgregar");
const cuerpoTabla  = document.getElementById("cuerpoTabla");
const totalGeneral = document.getElementById("totalGeneral");

// ─── Carga inicial desde Supabase (tabla Productos) ──────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    const { data: productos, error } = await supabase
        .from('Productos')
        .select('id, Nombre_del_producto, Cantidad_inicial, Precio_unitario');

    if (error) {
        console.error("Error cargando productos:", error.message);
        return;
    }

    productos.forEach(p => {
        agregarFilaTabla(p.id, p.Nombre_del_producto, p.Cantidad_inicial, p.Precio_unitario);
    });
    recalcularTotal();
});

// ─── Agregar producto ─────────────────────────────────────────────────────────
btnAgregar.addEventListener("click", async () => {
    const nombre   = document.getElementById("nombre").value.trim();
    const cantidad = parseInt(document.getElementById("cantidad").value);
    const precio   = parseFloat(document.getElementById("precio").value);

    if (!nombre || isNaN(cantidad) || isNaN(precio) || precio < 0) return;

    // Insertar en Supabase
    const { data, error } = await supabase
        .from('Productos')
        .insert([{
            Nombre_del_producto: nombre,
            Cantidad_inicial: cantidad,
            Precio_unitario: precio
        }])
        .select('id, Nombre_del_producto, Cantidad_inicial, Precio_unitario')
        .single();

    if (error) {
        console.error("Error al agregar producto:", error.message);
        alert("Error al agregar producto: " + error.message);
        return;
    }

    agregarFilaTabla(data.id, data.Nombre_del_producto, data.Cantidad_inicial, data.Precio_unitario);
    recalcularTotal();

    document.getElementById("nombre").value   = "";
    document.getElementById("cantidad").value = "1";
    document.getElementById("precio").value   = "";
    document.getElementById("nombre").focus();
});

// ─── Renderizar fila en tabla ─────────────────────────────────────────────────
function agregarFilaTabla(id, nombre, cantidad, precio) {
    const fila = document.createElement("tr");
    fila.dataset.id = id;
    fila.innerHTML = `
        <td class="celda-nombre">${nombre}</td>
        <td><button class="menos">–</button> <span class="cant">${cantidad}</span> <button class="mas">+</button></td>
        <td class="celda-precio">$<span class="precio">${parseFloat(precio).toFixed(2)}</span></td>
        <td>$<span class="total">${(cantidad * precio).toFixed(2)}</span></td>
        <td class="celda-acciones">
            <button class="editar" title="Editar">✏️</button>
            <button class="eliminar" title="Eliminar">🗑️</button>
        </td>
    `;
    cuerpoTabla.appendChild(fila);
    actualizarFila(fila);
}

// ─── Delegación de eventos en tabla ──────────────────────────────────────────
cuerpoTabla.addEventListener("click", async (evento) => {
    const fila = evento.target.closest("tr");
    if (!fila) return;
    const id = fila.dataset.id;

    if (evento.target.classList.contains("editar")) {
        iniciarModoEdicion(fila, evento.target);
        return;
    }
    if (evento.target.classList.contains("guardar-edicion")) {
        await guardarEdicion(fila, evento.target);
        return;
    }
    if (evento.target.classList.contains("eliminar")) {
        const { error } = await supabase.from('Productos').delete().eq('id', id);
        if (error) { alert("Error al eliminar: " + error.message); return; }
        fila.remove();
        recalcularTotal();
        return;
    }
    if (evento.target.classList.contains("mas")) {
        const spanCant = fila.querySelector(".cant");
        const nuevaCant = parseInt(spanCant.textContent) + 1;
        spanCant.textContent = nuevaCant;
        await supabase.from('Productos').update({ Cantidad_inicial: nuevaCant }).eq('id', id);
    }
    if (evento.target.classList.contains("menos")) {
        const spanCant = fila.querySelector(".cant");
        const cant = parseInt(spanCant.textContent);
        if (cant > 0) {
            spanCant.textContent = cant - 1;
            await supabase.from('Productos').update({ Cantidad_inicial: cant - 1 }).eq('id', id);
        }
    }
    actualizarFila(fila);
    recalcularTotal();
});

// ─── Modo edición ─────────────────────────────────────────────────────────────
function iniciarModoEdicion(fila, boton) {
    if (fila.classList.contains("editando")) return;
    fila.classList.add("editando");

    const celdaNombre    = fila.cells[0];
    const celdaPrecio    = fila.querySelector(".celda-precio");
    const nombreOriginal = celdaNombre.textContent.trim();
    const precioOriginal = parseFloat(fila.querySelector(".precio").textContent);

    celdaNombre.innerHTML = `<input type="text"   class="entrada-edicion entrada-nombre" value="${nombreOriginal}">`;
    celdaPrecio.innerHTML = `<input type="number" class="entrada-edicion entrada-precio" value="${precioOriginal.toFixed(2)}" step="0.01" min="0">`;

    const entradaNombre = celdaNombre.querySelector(".entrada-nombre");
    const entradaPrecio = celdaPrecio.querySelector(".entrada-precio");
    entradaNombre.focus();
    entradaNombre.select();

    const manejarTecla = (evento) => {
        if (evento.key === "Enter")  guardarEdicion(fila, boton);
        if (evento.key === "Escape") cancelarEdicion(fila, boton, nombreOriginal, precioOriginal);
    };
    entradaNombre.addEventListener("keydown", manejarTecla);
    entradaPrecio.addEventListener("keydown", manejarTecla);

    boton.textContent = "✓";
    boton.classList.replace("editar", "guardar-edicion");
    boton.title = "Guardar cambios";
}

async function guardarEdicion(fila, boton) {
    const celdaNombre = fila.cells[0];
    const celdaPrecio = fila.querySelector(".celda-precio");
    const nuevoNombre = (celdaNombre.querySelector(".entrada-nombre")?.value || "").trim();
    const nuevoPrecio = parseFloat(celdaPrecio.querySelector(".entrada-precio")?.value);

    if (!nuevoNombre || isNaN(nuevoPrecio) || nuevoPrecio < 0) return;

    const id = fila.dataset.id;
    const { error } = await supabase
        .from('Productos')
        .update({ Nombre_del_producto: nuevoNombre, Precio_unitario: nuevoPrecio })
        .eq('id', id);

    if (error) { alert("Error al guardar edición: " + error.message); return; }

    celdaNombre.textContent  = nuevoNombre;
    celdaPrecio.innerHTML    = `$<span class="precio">${nuevoPrecio.toFixed(2)}</span>`;
    fila.classList.remove("editando");

    boton.textContent = "✏️";
    boton.classList.replace("guardar-edicion", "editar");
    boton.title = "Editar";

    actualizarFila(fila);
    recalcularTotal();
}

function cancelarEdicion(fila, boton, nombreOriginal, precioOriginal) {
    fila.cells[0].textContent                    = nombreOriginal;
    fila.querySelector(".celda-precio").innerHTML = `$<span class="precio">${precioOriginal.toFixed(2)}</span>`;
    fila.classList.remove("editando");

    boton.textContent = "✏️";
    boton.classList.replace("guardar-edicion", "editar");
    boton.title = "Editar";
}

// ─── Utilidades ──────────────────────────────────────────────────────────────
function actualizarFila(fila) {
    if (fila.classList.contains("editando")) return;
    const cantidad = parseInt(fila.querySelector(".cant").textContent);
    const precio   = parseFloat(fila.querySelector(".precio").textContent);
    fila.querySelector(".total").textContent = (cantidad * precio).toFixed(2);
    fila.classList.toggle("stock-bajo", cantidad === 0);
}

function recalcularTotal() {
    let suma = 0;
    document.querySelectorAll(".total").forEach(el => suma += parseFloat(el.textContent) || 0);
    totalGeneral.textContent = "Total general: $" + suma.toFixed(2);
}
