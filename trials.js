import { supportSteps } from "./support.js";
// La maqueta y el modo de imágenes usan los mismos pasos y respuestas.
// Cada encuadre especifica centro, ancho, alto, giro, elevación y profundidad libre.
const fingerprint = [1.241, 1.27, 2.026, 0.52, 0.63, 0.34, 0.12, 0.6];
const perimeter = [3.37, 1.067, 4.052, 4.35, 2.28, 0.26, 0.17, 3];
const lounge = [-1.55, 1.19, 1.45, 2.34, 1.85, 3.02, 0.17, 0.76];
const tower = [1.35, 1.105, -2.54, 0.9, 0.99, -1.03, 0.18, 0.58];
export const trials = [
  [
    {
      label: "Ver por la cámara",
      next: 3,
      alt: ["Ver ángulos", 1],
      note: "Prueba el reconocimiento facial con dos perfiles de ejemplo.",
      status: "Cámara de la entrada",
      shot: [0.15, 2.15, 2.64, 1.04, 0.79, 0.54, 0.18, 1.35],
    },
    {
      label: "Girar al portón",
      note: "La cámara apunta a la puerta. El cono azul muestra el área que queda dentro del encuadre.",
      status: "Vista de la puerta",
      shot: [0.15, 1.14, 2.98, 4.25, 3.65, 0.32, 0.56, 5],
    },
    {
      label: "Ver la cámara",
      next: 0,
      note: "Ahora ves el portón. La puerta queda fuera del encuadre al cambiar la orientación.",
      status: "Vista del portón",
      shot: [-1.44, 1.19, 3.16, 6.95, 4.55, 0.19, 0.65, 6],
    },
    {
      label: "Ver resultado",
      alt: ["Ver ángulos", 1],
      note: "Desliza hacia arriba sobre el visor o usa la rueda para formar la malla punto por punto. Al final verás si el rostro coincide.",
      status: "Desliza para escanear",
    },
    {
      label: "Probar otra visita",
      alt: ["Ver ángulos", 1],
      note: "La malla coincide con el perfil de Ana. Prueba ahora con una visita sin registrar.",
      status: "Perfil reconocido · Ana",
    },
    {
      label: "Repetir con Ana",
      alt: ["Ver ángulos", 1],
      note: "La malla no coincide con los perfiles de ejemplo. Una cámara compatible puede avisarte para que revises la visita.",
      status: "Visita sin identificar",
      warn: true,
    },
  ],
  [
    {
      label: "Mostrar cobertura",
      note: "Enciende el punto de acceso y observa hasta dónde llega la señal en este ejemplo.",
      status: "Punto de acceso",
      shot: [-3.06, 1.09, 0.05, 1.05, 0.82, 0.44, 0.39, 0.68],
    },
    {
      label: "Añadir otro punto",
      note: "La señal se concentra a la izquierda. Prueba un segundo punto en el otro extremo.",
      status: "Un punto activo",
      shot: [0.08, 0.97, -0.56, 11.06, 7.45, 0.13, 1.14, 8],
    },
    {
      label: "Reiniciar prueba",
      note: "El segundo punto amplía la zona cubierta. La cobertura real se comprueba en el lugar.",
      status: "Dos puntos activos",
      shot: [0.08, 0.97, -0.56, 11.06, 7.45, 0.13, 1.14, 8],
    },
  ],
  [
    {
      label: "Probar conexión",
      note: "Prueba el enlace de la antena con el cielo despejado y después con un obstáculo.",
      status: "Antena en el techo",
      shot: [3.31, 2.93, -2.17, 2.77, 1.88, 0.45, 0.45, 2.15],
    },
    {
      label: "Simular obstáculo",
      note: "La ruta está libre. Los pulsos representan la comunicación de la antena con el satélite.",
      status: "Enlace establecido",
      shot: [3.06, 4.37, -2.04, 4.68, 5.94, 0.33, 0.28, 5],
    },
    {
      label: "Retirar obstáculo",
      next: 1,
      note: "Una obstrucción interrumpe el enlace en esta simulación. Retírala para recuperar la señal.",
      status: "Enlace interrumpido",
      warn: true,
      shot: [3.06, 4.37, -2.04, 4.68, 5.94, 0.33, 0.28, 5],
    },
  ],
  supportSteps,
  [
    {
      label: "Usar tarjeta válida",
      note: "Prueba el lector del portón con una tarjeta autorizada o con una sin permiso.",
      status: "Esperando tarjeta",
      alt: ["Sin permiso", 2],
      shot: [-4.821, 1.02, 4.174, 0.65, 0.58, -0.29, 0.12, 1.22],
    },
    {
      label: "Cerrar portón",
      next: 0,
      note: "El lector reconoce la tarjeta y abre el portón. Ciérralo para probar otro acceso.",
      status: "Acceso autorizado",
      shot: [-2.61, 0.97, 3.53, 6.59, 3.96, 0.18, 0.34, 5],
    },
    {
      label: "Usar tarjeta válida",
      next: 1,
      note: "La tarjeta no está autorizada. El lector marca el rechazo y el portón permanece cerrado.",
      status: "Acceso denegado",
      warn: true,
      shot: [-4.55, 1.02, 4.174, 1.53, 1.16, -0.08, 0.24, 1.5],
    },
  ],
  [
    {
      label: "Armar alarma",
      note: "Activa el sensor de la entrada y prueba qué sucede al detectar movimiento.",
      status: "Alarma desactivada",
      shot: [4.52, 1.775, 2.041, 0.87, 0.84, -0.32, 0.075, 0.26],
    },
    {
      label: "Simular movimiento",
      note: "El sensor está armado. Simula que alguien cruza la zona de detección.",
      status: "Sensor armado",
      shot: [3.86, 1.04, 2.84, 4.46, 4.5, -0.37, 0.72, 4],
    },
    {
      label: "Desactivar alarma",
      note: "El sensor detectó movimiento en la entrada. El aviso se muestra solo en esta demostración.",
      status: "Alerta de movimiento",
      warn: true,
      shot: [3.86, 1.04, 2.84, 4.46, 4.5, -0.37, 0.72, 4],
    },
  ],
  [
    {
      label: "Huella válida",
      alt: ["Sin permiso", 2],
      note: "Prueba el lector de la puerta con dos huellas de ejemplo. Instalamos y mantenemos accesos biométricos.",
      status: "Lector de huellas",
      shot: fingerprint,
    },
    {
      label: "Cerrar puerta",
      next: 0,
      note: "La huella coincide con un perfil autorizado y se abre la puerta. Ciérrala para probar otro perfil.",
      status: "Huella autorizada",
      shot: [0.39, 1.08, 1.9, 3.52, 3.78, 0.32, 0.165, 1.52],
    },
    {
      label: "Huella válida",
      next: 1,
      note: "La huella de ejemplo no tiene permiso. La cerradura se mantiene bloqueada.",
      status: "Huella rechazada",
      warn: true,
      shot: fingerprint,
    },
  ],
  [
    {
      label: "Simular falla",
      note: "Instalamos cercados eléctricos y hacemos mantenimiento. Prueba cómo se indica una falla en el perímetro.",
      status: "Cercado activo",
      shot: perimeter,
    },
    {
      label: "Simular mantenimiento",
      note: "El sistema detectó una falla. El tramo que necesita revisión técnica se ilumina en rojo.",
      status: "Falla en el cercado",
      warn: true,
      shot: [3.94, 1.16, 4.08, 2.68, 1.82, -0.22, 0.15, 2],
    },
    {
      label: "Repetir prueba",
      note: "Después de la revisión técnica y la prueba de funcionamiento, el indicador vuelve a verde.",
      status: "Perímetro restablecido",
      shot: perimeter,
    },
  ],
  [
    {
      label: "Encender la luz",
      note: "Controla tu casa desde el móvil o por voz. Toca el altavoz para simular «Enciende la luz».",
      status: "Hogar conectado",
      shot: lounge,
    },
    {
      label: "Bajar persianas",
      note: "La lámpara se enciende. Prueba el control automático de cortinas y persianas para tener más privacidad.",
      status: "Luz encendida",
      shot: lounge,
    },
    {
      label: "Activar audio",
      note: "Las persianas ya están bajas. Activa el audio envolvente y observa cómo responden los altavoces.",
      status: "Persianas cerradas",
      shot: lounge,
    },
    {
      label: "Simular salida",
      note: "Los altavoces se sincronizan. Prueba la rutina «Me voy» para apagar la luz y el audio y activar la seguridad.",
      status: "Audio sincronizado",
      shot: [-1.55, 1.04, 1.41, 2.12, 1.48, 3.12, 0.21, 0.74],
    },
    {
      label: "Volver a casa",
      note: "La cámara y la alarma quedan activas. Puedes revisar los avisos desde el móvil.",
      status: "Cámara y alarma activas",
      shot: lounge,
    },
  ],
  [
    {
      label: "Montar componentes",
      note: "Armamos tu PC para estudiar, trabajar o jugar. Prueba cómo se monta una torre paso a paso.",
      status: "Gabinete abierto",
      shot: tower,
    },
    {
      label: "Instalar gráfica",
      note: "La placa base ya tiene procesador, refrigeración, memoria y SSD. Añade la tarjeta gráfica.",
      status: "Placa y memoria instaladas",
      shot: [1.34, 1.11, -2.54, 0.81, 0.93, -1.29, 0.11, 0.49],
    },
    {
      label: "Encender PC",
      note: "Con la gráfica y la fuente conectadas, cierra el gabinete y prueba el primer encendido.",
      status: "Componentes conectados",
      shot: tower,
    },
    {
      label: "Volver a armar",
      note: "La PC de ejemplo arrancó. En tu cotización puedes indicar el uso, el presupuesto y las piezas que ya tienes.",
      status: "Prueba de arranque correcta",
      shot: [1.35, 1.105, -2.54, 0.96, 1, -0.79, 0.19, 0.6],
    },
  ],
];
