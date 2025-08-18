/**
 * Clase principal para manejar el temporizador Pomodoro
 * Implementa toda la funcionalidad de la aplicación
 */
class TemporizadorPomodoro {
    constructor() {
        // Configuración de los diferentes modos de temporizador
        this.modos = {
            pomodoro: { tiempo: 25 * 60, etiqueta: 'Tiempo de Trabajo' },
            'short-break': { tiempo: 5 * 60, etiqueta: 'Descanso Corto' },
            'long-break': { tiempo: 30 * 60, etiqueta: 'Descanso Largo' }
        };
        
        // Estado del temporizador
        this.modoActual = 'pomodoro';
        this.tiempoRestante = this.modos[this.modoActual].tiempo;
        this.estaFuncionando = false;
        this.temporizador = null;
        
        // Estadísticas guardadas en localStorage
        this.pomodorosCompletados = parseInt(localStorage.getItem('pomodorosCompletados')) || 0;
        this.tiempoTotal = parseInt(localStorage.getItem('tiempoTotal')) || 0;
        this.racha = parseInt(localStorage.getItem('racha')) || 0;
        
        // Configuraciones
        this.inicioAutomaticoDescansos = localStorage.getItem('inicioAutomaticoDescansos') === 'true';
        this.notificacionesActivadas = localStorage.getItem('notificaciones') !== 'false';
        
        // Inicializar la aplicación
        this.inicializarElementos();
        this.inicializarEventListeners();
        this.actualizarDisplay();
        this.actualizarEstadisticas();
        this.cargarConfiguracion();
        this.solicitarPermisoNotificaciones();
    }
    
    /**
     * Inicializa todas las referencias a elementos DOM
     */
    inicializarElementos() {
        // Elementos del temporizador
        this.displayTemporizador = document.getElementById('timer');
        this.etiquetaModo = document.getElementById('mode-label');
        this.botonIniciarPausar = document.getElementById('start-pause-btn');
        this.botonReiniciar = document.getElementById('reset-btn');
        this.anilloProgreso = document.querySelector('.progress-ring-fill');
        this.botonesNavegacion = document.querySelectorAll('.nav-btn');
        
        // Elementos de configuración
        this.botonConfiguracion = document.getElementById('settings-toggle');
        this.panelConfiguracion = document.getElementById('settings-panel');
        
        // Elementos de notificación
        this.notificacion = document.getElementById('notification');
        this.textoNotificacion = document.getElementById('notification-text');
        
        // Elementos de estadísticas
        this.displayPomodorosCompletados = document.getElementById('completed-pomodoros');
        this.displayTiempoTotal = document.getElementById('total-time');
        this.displayRacha = document.getElementById('streak');
        
        // Elementos de configuración de tiempos
        this.deslizadorTiempoPomodoro = document.getElementById('pomodoro-time');
        this.deslizadorDescansoCorto = document.getElementById('short-break-time');
        this.deslizadorDescansoLargo = document.getElementById('long-break-time');
        this.displayValorPomodoro = document.getElementById('pomodoro-value');
        this.displayValorDescansoCorto = document.getElementById('short-break-value');
        this.displayValorDescansoLargo = document.getElementById('long-break-value');
        this.checkboxInicioAutomatico = document.getElementById('auto-start-breaks');
        this.checkboxNotificaciones = document.getElementById('notifications');
        this.botonReiniciarEstadisticas = document.getElementById('reset-stats-btn');
        
        // Configurar el anillo de progreso
        this.circunferencia = 2 * Math.PI * 140;
        this.anilloProgreso.style.strokeDasharray = this.circunferencia;
    }
    
    /**
     * Configura todos los event listeners de la aplicación
     */
    inicializarEventListeners() {
        // Controles principales del temporizador
        this.botonIniciarPausar.addEventListener('click', () => this.alternarTemporizador());
        this.botonReiniciar.addEventListener('click', () => this.reiniciarTemporizador());
        
        // Botones de navegación entre modos
        this.botonesNavegacion.forEach(boton => {
            boton.addEventListener('click', () => {
                const modo = boton.dataset.mode;
                this.cambiarModo(modo);
            });
        });
        
        // Panel de configuración
        this.botonConfiguracion.addEventListener('click', () => this.alternarConfiguracion());
        
        // Configuración de tiempo de Pomodoro
        this.deslizadorTiempoPomodoro.addEventListener('input', (e) => {
            this.displayValorPomodoro.textContent = e.target.value;
            this.modos.pomodoro.tiempo = parseInt(e.target.value) * 60;
            if (this.modoActual === 'pomodoro') {
                this.tiempoRestante = this.modos.pomodoro.tiempo;
                this.actualizarDisplay();
            }
            this.guardarConfiguracion();
        });
        
        // Configuración de tiempo de descanso corto
        this.deslizadorDescansoCorto.addEventListener('input', (e) => {
            this.displayValorDescansoCorto.textContent = e.target.value;
            this.modos['short-break'].tiempo = parseInt(e.target.value) * 60;
            if (this.modoActual === 'short-break') {
                this.tiempoRestante = this.modos['short-break'].tiempo;
                this.actualizarDisplay();
            }
            this.guardarConfiguracion();
        });
        
        // Configuración de tiempo de descanso largo
        this.deslizadorDescansoLargo.addEventListener('input', (e) => {
            this.displayValorDescansoLargo.textContent = e.target.value;
            this.modos['long-break'].tiempo = parseInt(e.target.value) * 60;
            if (this.modoActual === 'long-break') {
                this.tiempoRestante = this.modos['long-break'].tiempo;
                this.actualizarDisplay();
            }
            this.guardarConfiguracion();
        });
        
        // Configuración de inicio automático
        this.checkboxInicioAutomatico.addEventListener('change', (e) => {
            this.inicioAutomaticoDescansos = e.target.checked;
            this.guardarConfiguracion();
        });
        
        // Configuración de notificaciones
        this.checkboxNotificaciones.addEventListener('change', (e) => {
            this.notificacionesActivadas = e.target.checked;
            this.guardarConfiguracion();
        });
        
        // Botón de reiniciar estadísticas
        this.botonReiniciarEstadisticas.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que quieres reiniciar todas las estadísticas? Esta acción no se puede deshacer.')) {
                this.reiniciarEstadisticas();
            }
        });
        
        // Atajos de teclado
        document.addEventListener('keydown', (e) => {
            // Evitar activar atajos cuando se está escribiendo
            if (e.target.matches('input')) return;
            
            if (e.code === 'Space') {
                e.preventDefault();
                this.alternarTemporizador();
            } else if (e.code === 'Escape') {
                this.reiniciarTemporizador();
            }
        });
    }
    
    /**
     * Alterna entre iniciar y pausar el temporizador
     */
    alternarTemporizador() {
        if (this.estaFuncionando) {
            this.pausarTemporizador();
        } else {
            this.iniciarTemporizador();
        }
    }
    
    /**
     * Inicia el temporizador
     */
    iniciarTemporizador() {
        this.estaFuncionando = true;
        this.actualizarBotonIniciarPausar();
        
        this.temporizador = setInterval(() => {
            this.tiempoRestante--;
            this.actualizarDisplay();
            
            if (this.tiempoRestante <= 0) {
                this.completarSesion();
            }
        }, 1000);
    }
    
    /**
     * Pausa el temporizador
     */
    pausarTemporizador() {
        this.estaFuncionando = false;
        clearInterval(this.temporizador);
        this.actualizarBotonIniciarPausar();
    }
    
    /**
     * Reinicia el temporizador al tiempo inicial del modo actual
     */
    reiniciarTemporizador() {
        this.pausarTemporizador();
        this.tiempoRestante = this.modos[this.modoActual].tiempo;
        this.actualizarDisplay();
    }
    
    /**
     * Se ejecuta cuando se completa una sesión (tiempo llega a 0)
     */
    completarSesion() {
        this.pausarTemporizador();
        
        if (this.modoActual === 'pomodoro') {
            // Actualizar estadísticas de pomodoro completado
            this.pomodorosCompletados++;
            this.tiempoTotal += this.modos.pomodoro.tiempo;
            this.racha++;
            localStorage.setItem('pomodorosCompletados', this.pomodorosCompletados);
            localStorage.setItem('tiempoTotal', this.tiempoTotal);
            localStorage.setItem('racha', this.racha);
            
            this.mostrarNotificacion('¡Pomodoro completado! Tiempo para un descanso.');
            
            // Cambiar automáticamente al modo de descanso
            const siguienteModo = this.pomodorosCompletados % 4 === 0 ? 'long-break' : 'short-break';
            this.cambiarModo(siguienteModo);
            
            // Iniciar automáticamente si está configurado
            if (this.inicioAutomaticoDescansos) {
                setTimeout(() => this.iniciarTemporizador(), 2000);
            }
        } else {
            // Fin del descanso
            this.mostrarNotificacion('¡Descanso terminado! Vamos a trabajar.');
            this.cambiarModo('pomodoro');
            
            // Iniciar automáticamente si está configurado
            if (this.inicioAutomaticoDescansos) {
                setTimeout(() => this.iniciarTemporizador(), 2000);
            }
        }
        
        this.actualizarEstadisticas();
        this.agregarEfectoPulso();
    }
    
    /**
     * Cambia entre diferentes modos (pomodoro, descanso corto, descanso largo)
     */
    cambiarModo(modo) {
        if (this.estaFuncionando) {
            this.pausarTemporizador();
        }
        
        this.modoActual = modo;
        this.tiempoRestante = this.modos[modo].tiempo;
        
        // Actualizar botón activo en la navegación
        this.botonesNavegacion.forEach(boton => {
            boton.classList.toggle('active', boton.dataset.mode === modo);
        });
        
        this.actualizarDisplay();
    }
    
    /**
     * Actualiza la visualización del temporizador y el progreso
     */
    actualizarDisplay() {
        const minutos = Math.floor(this.tiempoRestante / 60);
        const segundos = this.tiempoRestante % 60;
        
        // Mostrar tiempo en formato MM:SS
        this.displayTemporizador.textContent = 
            `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
        this.etiquetaModo.textContent = this.modos[this.modoActual].etiqueta;
        
        // Actualizar anillo de progreso
        const tiempoTotal = this.modos[this.modoActual].tiempo;
        const progreso = (tiempoTotal - this.tiempoRestante) / tiempoTotal;
        const offset = this.circunferencia - (progreso * this.circunferencia);
        this.anilloProgreso.style.strokeDashoffset = offset;
        
        // Actualizar título de la página
        document.title = `${this.displayTemporizador.textContent} - ${this.modos[this.modoActual].etiqueta}`;
    }
    
    /**
     * Actualiza el texto y icono del botón de iniciar/pausar
     */
    actualizarBotonIniciarPausar() {
        const icono = this.botonIniciarPausar.querySelector('i');
        
        if (this.estaFuncionando) {
            icono.className = 'fas fa-pause';
            this.botonIniciarPausar.innerHTML = '<i class="fas fa-pause"></i> Pausar';
        } else {
            icono.className = 'fas fa-play';
            this.botonIniciarPausar.innerHTML = '<i class="fas fa-play"></i> Iniciar';
        }
    }
    
    /**
     * Actualiza la visualización de las estadísticas
     */
    actualizarEstadisticas() {
        this.displayPomodorosCompletados.textContent = this.pomodorosCompletados;
        this.displayRacha.textContent = this.racha;
        
        // Formatear tiempo total en horas y minutos
        const horas = Math.floor(this.tiempoTotal / 3600);
        const minutos = Math.floor((this.tiempoTotal % 3600) / 60);
        this.displayTiempoTotal.textContent = `${horas}h ${minutos}m`;
    }
    
    /**
     * Reinicia todas las estadísticas a cero
     */
    reiniciarEstadisticas() {
        this.pomodorosCompletados = 0;
        this.tiempoTotal = 0;
        this.racha = 0;
        this.fechaUltimoPomodoro = null;
        
        // Actualizar la visualización
        this.actualizarEstadisticas();
        
        // Guardar las estadísticas reiniciadas
        this.guardarConfiguracion();
        
        // Mostrar notificación de confirmación
        this.mostrarNotificacion('¡Estadísticas reiniciadas exitosamente!', 'success');
    }
    
    /**
     * Alterna la visibilidad del panel de configuración
     */
    alternarConfiguracion() {
        this.panelConfiguracion.classList.toggle('active');
    }
    
    /**
     * Carga la configuración guardada desde localStorage
     */
    cargarConfiguracion() {
        const tiempoPomodoroGuardado = localStorage.getItem('tiempoPomodoro');
        const tiempoDescansoCortoGuardado = localStorage.getItem('tiempoDescansoCorto');
        const tiempoDescansoLargoGuardado = localStorage.getItem('tiempoDescansoLargo');
        
        // Cargar tiempo de Pomodoro
        if (tiempoPomodoroGuardado) {
            this.deslizadorTiempoPomodoro.value = tiempoPomodoroGuardado;
            this.displayValorPomodoro.textContent = tiempoPomodoroGuardado;
            this.modos.pomodoro.tiempo = parseInt(tiempoPomodoroGuardado) * 60;
        }
        
        // Cargar tiempo de descanso corto
        if (tiempoDescansoCortoGuardado) {
            this.deslizadorDescansoCorto.value = tiempoDescansoCortoGuardado;
            this.displayValorDescansoCorto.textContent = tiempoDescansoCortoGuardado;
            this.modos['short-break'].tiempo = parseInt(tiempoDescansoCortoGuardado) * 60;
        }
        
        // Cargar tiempo de descanso largo
        if (tiempoDescansoLargoGuardado) {
            this.deslizadorDescansoLargo.value = tiempoDescansoLargoGuardado;
            this.displayValorDescansoLargo.textContent = tiempoDescansoLargoGuardado;
            this.modos['long-break'].tiempo = parseInt(tiempoDescansoLargoGuardado) * 60;
        }
        
        // Cargar configuraciones de checkboxes
        this.checkboxInicioAutomatico.checked = this.inicioAutomaticoDescansos;
        this.checkboxNotificaciones.checked = this.notificacionesActivadas;
        
        // Actualizar tiempo si estamos en modo pomodoro
        if (this.modoActual === 'pomodoro') {
            this.tiempoRestante = this.modos.pomodoro.tiempo;
            this.actualizarDisplay();
        }
    }
    
    /**
     * Guarda la configuración actual en localStorage
     */
    guardarConfiguracion() {
        localStorage.setItem('tiempoPomodoro', this.deslizadorTiempoPomodoro.value);
        localStorage.setItem('tiempoDescansoCorto', this.deslizadorDescansoCorto.value);
        localStorage.setItem('tiempoDescansoLargo', this.deslizadorDescansoLargo.value);
        localStorage.setItem('inicioAutomaticoDescansos', this.inicioAutomaticoDescansos);
        localStorage.setItem('notificaciones', this.notificacionesActivadas);
    }
    
    /**
     * Solicita permiso para mostrar notificaciones del navegador
     */
    async solicitarPermisoNotificaciones() {
        if ('Notification' in window && Notification.permission === 'default') {
            await Notification.requestPermission();
        }
    }
    
    /**
     * Muestra una notificación personalizada y del sistema
     */
    mostrarNotificacion(mensaje) {
        // Mostrar notificación personalizada en la página
        this.textoNotificacion.textContent = mensaje;
        this.notificacion.classList.add('show');
        
        setTimeout(() => {
            this.notificacion.classList.remove('show');
        }, 4000);
        
        // Mostrar notificación del sistema si está permitida
        if (this.notificacionesActivadas && 'Notification' in window && Notification.permission === 'granted') {
            new Notification('Temporizador Pomodoro', {
                body: mensaje,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%236366f1"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
                tag: 'temporizador-pomodoro'
            });
        }
        
        // Reproducir sonido de notificación
        this.reproducirSonidoNotificacion();
    }
    
    /**
     * Reproduce un sonido de notificación usando Web Audio API
     */
    reproducirSonidoNotificacion() {
        try {
            // Crear contexto de audio
            const contextoAudio = new (window.AudioContext || window.webkitAudioContext)();
            const oscilador = contextoAudio.createOscillator();
            const nodoGanancia = contextoAudio.createGain();
            
            // Conectar nodos de audio
            oscilador.connect(nodoGanancia);
            nodoGanancia.connect(contextoAudio.destination);
            
            // Configurar frecuencias para crear una melodía agradable
            oscilador.frequency.setValueAtTime(800, contextoAudio.currentTime);
            oscilador.frequency.setValueAtTime(600, contextoAudio.currentTime + 0.1);
            oscilador.frequency.setValueAtTime(800, contextoAudio.currentTime + 0.2);
            
            // Configurar volumen con fade out
            nodoGanancia.gain.setValueAtTime(0.3, contextoAudio.currentTime);
            nodoGanancia.gain.exponentialRampToValueAtTime(0.01, contextoAudio.currentTime + 0.3);
            
            // Reproducir sonido
            oscilador.start(contextoAudio.currentTime);
            oscilador.stop(contextoAudio.currentTime + 0.3);
        } catch (error) {
            console.log('No se pudo reproducir el sonido de notificación:', error);
        }
    }
    
    /**
     * Agrega un efecto visual de pulso al completar una sesión
     */
    agregarEfectoPulso() {
        const circuloTemporizador = document.querySelector('.timer-circle');
        circuloTemporizador.classList.add('pulse');
        
        setTimeout(() => {
            circuloTemporizador.classList.remove('pulse');
        }, 2000);
    }
}

// Inicializar la aplicación cuando el DOM esté cargado
document.addEventListener('DOMContentLoaded', () => {
    new TemporizadorPomodoro();
});

// Funcionalidad del switch de tema día/noche
document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    
    // Cargar tema guardado
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        body.classList.add('light-theme');
        themeToggle.checked = false; // Sol = tema claro
    } else {
        themeToggle.checked = true; // Luna = tema oscuro
    }
    
    // Escuchar cambios en el switch
    themeToggle.addEventListener('change', () => {
        if (themeToggle.checked) {
            // Checked = Luna = Tema oscuro
            body.classList.remove('light-theme');
            localStorage.setItem('theme', 'dark');
        } else {
            // Unchecked = Sol = Tema claro
            body.classList.add('light-theme');
            localStorage.setItem('theme', 'light');
        }
    });
});

// Registrar Service Worker para funcionalidad PWA (opcional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registro => {
                console.log('Service Worker registrado: ', registro);
            })
            .catch(errorRegistro => {
                console.log('Error al registrar Service Worker: ', errorRegistro);
            });
    });
}