// El monitor, los controles y el modo sin WebGL comparten los mismos pasos.
const desk = [0.62, 1.245, -2.72, 1.93, 1.22, 0.26, 0.29, 1.13];
const closeup = [0.62, 1.29, -2.788, 1.49, 1.06, 0.025, 0.075, 0.87];

export const supportCases = [];
export const supportSteps = [];
function addCase(name, steps) {
  const start = supportSteps.length;
  supportCases.push({ name, start });
  steps.forEach(([status, subtitle, label, note, warn = false], index) => {
    const done = index === steps.length - 1;
    supportSteps.push({
      status,
      subtitle,
      label: done ? "Repetir prueba" : label,
      note,
      warn,
      shot: index === 0 ? desk : closeup,
      next: done ? start : start + index + 1,
      index,
      total: steps.length,
    });
  });
}

addCase("Formateo y reinstalación", [
  [
    "Sistema con fallas",
    "Hay archivos por conservar",
    "Simular respaldo",
    "Antes de formatear la PC de ejemplo, guarda una copia de los archivos.",
  ],
  [
    "Copia verificada",
    "Fotos y documentos a salvo",
    "Simular formateo",
    "El formateo borra el disco. Con la copia verificada, simula la reinstalación del sistema.",
  ],
  [
    "Sistema reinstalado",
    "Controladores instalados",
    "Restaurar archivos",
    "La PC ya inicia. Recupera los archivos de la copia y comprueba que se abran.",
  ],
  [
    "Archivos restaurados",
    "Inicio y documentos verificados",
    null,
    "El equipo de ejemplo inicia con el sistema limpio y los archivos recuperados.",
  ],
]);
addCase("PC lenta o disco lleno", [
  [
    "Diagnóstico de disco",
    "Listo para analizar",
    "Iniciar diagnóstico",
    "Esta PC tarda en abrir programas. Revisa cuánto espacio libre queda.",
  ],
  [
    "Disco ocupado al 96 %",
    "Queda un 4 % libre",
    "Liberar espacio",
    "El disco está casi lleno. Simula la limpieza de archivos temporales.",
    true,
  ],
  [
    "Disco ocupado al 68 %",
    "Ahora queda un 32 % libre",
    null,
    "La limpieza liberó espacio sin tocar los documentos de la PC de ejemplo.",
  ],
]);
addCase("Respaldo y cambio de equipo", [
  [
    "Cambio de equipo",
    "Fotos, documentos y proyectos",
    "Preparar copia",
    "Elige qué conservar antes de pasar de una computadora a otra.",
  ],
  [
    "Respaldo listo",
    "Las carpetas ya tienen copia",
    "Transferir archivos",
    "Pasa las carpetas a la PC nueva y comprueba que se puedan abrir.",
  ],
  [
    "Transferencia verificada",
    "Archivos disponibles en la otra PC",
    null,
    "El equipo nuevo ya tiene los archivos. La copia de respaldo se conserva.",
  ],
]);
addCase("Virus y programas no deseados", [
  [
    "Ventanas inesperadas",
    "El navegador abre anuncios",
    "Analizar equipo",
    "Aparecen anuncios al encender la PC. Simula una revisión para buscar la causa.",
  ],
  [
    "Programa no deseado",
    "Se inicia con el sistema",
    "Simular limpieza",
    "La revisión encontró un programa que abre anuncios. Retíralo y repite el análisis.",
    true,
  ],
  [
    "Revisión completada",
    "Sin alertas en el segundo análisis",
    null,
    "Tras reiniciar el equipo de ejemplo, el navegador abre sin anuncios.",
  ],
]);
addCase("Programas y controladores", [
  [
    "Impresora sin conexión",
    "Dispositivo sin configurar",
    "Revisar instalación",
    "La PC no reconoce la impresora. Revisa el programa y el controlador instalados.",
  ],
  [
    "Falta el controlador",
    "Modelo de impresora identificado",
    "Instalar y probar",
    "Simula la instalación del controlador compatible e imprime una página de prueba.",
    true,
  ],
  [
    "Prueba de impresión",
    "Una página impresa",
    null,
    "El sistema ya reconoce la impresora y la página de prueba salió correctamente.",
  ],
]);
addCase("Mantenimiento y temperatura", [
  [
    "Ventilador ruidoso",
    "El equipo se calienta",
    "Revisar ventilación",
    "La PC se calienta y hace ruido al trabajar. Revisa la circulación de aire.",
  ],
  [
    "Ventilación obstruida",
    "Polvo en el disipador",
    "Simular mantenimiento",
    "La acumulación de polvo limita el paso del aire. Prueba una limpieza interna.",
    true,
  ],
  [
    "Ventilación despejada",
    "Prueba de temperatura completada",
    null,
    "En esta prueba, la temperatura se estabiliza después del mantenimiento.",
  ],
]);
