// Configuración de Supabase (CDN via skypack para uso sin bundler)
const SUPABASE_URL = 'https://atrolyudkzqvtsoxikgx.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0cm9seXVka3pxdnRzb3hpa2d4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNjkwNzEsImV4cCI6MjA5NDk0NTA3MX0.H0ieuNiWUz6_6MOyHeoy4nOw8FyFGJFIyE8BvAZSBp0';

// Inicializar cliente Supabase usando la librería CDN (cargada en index.html)
let supabase;

window.addEventListener('DOMContentLoaded', async () => {
    // Cargar Supabase desde CDN
    const { createClient } = window.supabase;
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
});

// Función para intercambiar entre formularios
function toggleForms() {
    document.getElementById('register-form').classList.toggle('hidden');
    document.getElementById('login-form').classList.toggle('hidden');
}

// Registro de usuario → guarda en tabla Emails de Supabase
async function register() {
    const user = document.getElementById('reg-user').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();

    if (user === "" || pass === "") {
        alert("Por favor, llena todos los campos");
        return;
    }

    // Verificar si el usuario ya existe
    const { data: existing } = await supabase
        .from('Emails')
        .select('usuario')
        .eq('usuario', user)
        .maybeSingle();

    if (existing) {
        alert("El usuario ya existe. Por favor elige otro nombre.");
        return;
    }

    // Insertar nuevo usuario en la tabla Emails
    const { error } = await supabase
        .from('Emails')
        .insert([{ usuario: user, contraseña: pass }]);

    if (error) {
        alert("Error al registrar: " + error.message);
        return;
    }

    alert("Usuario registrado con éxito");
    toggleForms();
}

// Inicio de sesión → valida contra tabla Emails de Supabase
async function login() {
    const user = document.getElementById('log-user').value.trim();
    const pass = document.getElementById('log-pass').value.trim();

    if (user === "" || pass === "") {
        alert("Por favor, llena todos los campos");
        return;
    }

    const { data, error } = await supabase
        .from('Emails')
        .select('usuario, contraseña')
        .eq('usuario', user)
        .eq('contraseña', pass)
        .maybeSingle();

    if (error) {
        alert("Error de conexión: " + error.message);
        return;
    }

    if (data) {
        // Guardar sesión en sessionStorage
        sessionStorage.setItem('usuario_logueado', user);
        showWelcome(user);
        setTimeout(() => {
            window.location.href = "../Sistema de inventario/index.html";
        }, 1000);
    } else {
        alert("Usuario o contraseña incorrectos");
    }
}

// Mostrar pantalla de bienvenida
function showWelcome(user) {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('welcome-screen').classList.remove('hidden');
    document.getElementById('display-user').innerText = user;
}

// Cierre de sesión
function logout() {
    sessionStorage.removeItem('usuario_logueado');
    document.getElementById('welcome-screen').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('log-user').value = "";
    document.getElementById('log-pass').value = "";
}
