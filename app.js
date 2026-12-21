import {
  drawScan,
  scanDuration,
  comparisonStart,
  pointCount,
} from "./scanner.js";
import { supportCases } from "./support.js";

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const svg = (name, cls = "") =>
  '<svg aria-hidden="true" class="' +
  cls +
  '"><use href="#' +
  name +
  '"/></svg>';
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const services = [
  {
    name: "Cámaras",
    quote: "Cámaras de seguridad",
    options: [
      "Asesoría",
      "Reconocimiento facial",
      "Detección de movimiento",
      "Ambas funciones",
    ],
  },
  { name: "Wi-Fi y redes" },
  { name: "Starlink" },
  {
    name: "Soporte técnico",
    options: ["Asesoría", ...supportCases.map((c) => c.name)],
  },
  { name: "Acceso por tarjeta" },
  { name: "Alarmas" },
  {
    name: "Acceso biométrico",
    options: ["Instalación", "Mantenimiento", "Ambos"],
  },
  {
    name: "Cercado eléctrico",
    options: ["Instalación", "Mantenimiento", "Ambos"],
  },
  {
    name: "Hogar inteligente",
    options: [
      "Integración completa",
      "Control por voz y móvil",
      "Iluminación automatizada",
      "Cortinas y persianas",
      "Audio envolvente",
      "Cámaras y alarmas",
    ],
  },
  {
    name: "Ensamblaje de PC",
    options: [
      "Asesoría",
      "Estudio y oficina",
      "Juegos",
      "Diseño y edición",
      "Ya tengo componentes",
    ],
  },
];
const tour = [0, 6, 4, 7, 5, 8, 1, 2, 3, 9];
const adjacent = (direction) =>
  tour[(tour.indexOf(selected) + direction + tour.length) % tour.length];
import { layoutPins } from "./pins.js";
import { trials } from "./trials.js";
const stories = [
  ["¿Quién está<br>en la puerta?"],
  [
    "Tu entrada<br>de noche.",
    "Prueba la visión nocturna. En la maqueta puedes explorar reconocimiento facial, accesos, cercado eléctrico y alarmas.",
    "Visión nocturna",
    "Volver a color",
  ],
  [
    "El Wi-Fi en<br>cada rincón.",
    "¿La señal se pierde al cambiar de habitación? Revisamos tu red y la ubicación de los equipos.",
    "Ver señal",
    "Ocultar señal",
  ],
  [
    "Internet<br>desde el cielo.",
    "Instalamos Starlink en tu vivienda o vehículo y te ayudamos a configurar la conexión.",
    "Ver enlace",
    "Ocultar enlace",
  ],
  [
    "Soporte<br>técnico.",
    "Desde un respaldo o un formateo hasta el mantenimiento de tu PC. Prueba seis casos en la maqueta.",
    "Ver casos",
  ],
];
const rail = $("#scroll"),
  frames = all(".frame"),
  sheet = $("dialog"),
  spaces = ["Casa", "Local", "Oficina"];
const chosen = new Set(),
  options = new Set();
let step = -1,
  space = 0,
  selected = -1,
  dark = true,
  camera,
  loading,
  audio,
  model = false;
const pins = services.map(({ name }, i) => {
  const b = document.createElement("button");
  b.className = "pin";
  b.setAttribute("aria-label", name);
  b.innerHTML = "<span></span><em>" + name + "</em>";
  b.onclick = () => focusPoint(selected === i ? -1 : i);
  $("#pins").append(b);
  return b;
});
$(".checks").innerHTML = tour
  .map((i) => {
    const { name, quote, options } = services[i];
    const dropdown = options
      ? '<select hidden id="option-' +
        i +
        '" data-service="' +
        i +
        '" aria-label="Opciones de ' +
        name +
        '">' +
        options.map((item) => "<option>" + item + "</option>").join("") +
        "</select>"
      : "";
    return (
      '<label><input type="checkbox" value="' +
      i +
      '">' +
      (quote || name) +
      "</label>" +
      dropdown
    );
  })
  .join("");
function update() {
  const names = tour
    .filter((i) => chosen.has(i))
    .map((i) => {
      const service = services[i];
      const choice = $("#option-" + i)?.value;
      const detail =
        choice === "Ambos"
          ? "Instalación y mantenimiento"
          : choice === "Ambas funciones"
            ? "Reconocimiento facial y detección de movimiento"
            : choice;
      return (service.quote || service.name) + (detail ? " · " + detail : "");
    });
  all(".checks select").forEach(
    (control) =>
      (control.hidden = !chosen.has(Number(control.dataset.service))),
  );
  $("#count").hidden = !names.length;
  $("#count").textContent = names.length;
  $("#quote").setAttribute(
    "aria-label",
    "Cotizar por WhatsApp" +
      (names.length ? " · " + names.length + " seleccionados" : ""),
  );
  const place = ["mi casa", "mi local", "mi oficina"][space];
  const note = $("#notes").value.trim();
  const text =
    "Hola, ACSECURECCS. " +
    (names.length
      ? "Quiero cotizar los siguientes servicios para " +
        place +
        ".\n• " +
        names.join("\n• ")
      : "Quisiera asesoría para " + place + ".") +
    (note ? "\n" + note : "");
  $("#message").textContent = text;
  $("#selectionInfo").textContent = names.length
    ? (names.length === 1 ? "1 servicio" : names.length + " servicios") +
      " · Revisa tu mensaje antes de enviarlo."
    : "Podrás revisar el mensaje antes de enviarlo.";
  $("#send").href =
    "https://wa.me/584241817197?text=" + encodeURIComponent(text);
  all(".checks input").forEach(
    (input) => (input.checked = chosen.has(Number(input.value))),
  );
  all(".tabs").forEach((el) =>
    Array.from(el.children).forEach((b, i) =>
      b.setAttribute("aria-pressed", space === i),
    ),
  );
  all("[data-add]").forEach((b) => {
    const has = chosen.has(Number(b.dataset.add));
    b.setAttribute("aria-pressed", has);
    b.innerHTML = has
      ? svg("check") + (b.id === "include" ? " En tu selección" : " Añadido")
      : svg("close", "plus") +
        (b.id === "include" ? " Añadir a mi selección" : " Añadir");
    b.setAttribute(
      "aria-label",
      (has ? "Quitar " : "Añadir ") + services[b.dataset.add].name,
    );
  });
  pins.forEach((b, i) => {
    const active = selected === i;
    b.classList.toggle("active", active);
    b.classList.toggle("included", chosen.has(i));
    b.setAttribute("aria-pressed", active);
    b.querySelector("span").innerHTML = svg("item-" + i);
  });
}
function toggle(i) {
  chosen.has(i) ? chosen.delete(i) : chosen.add(i);
  update();
  clickTone(575);
}
function quote() {
  update();
  sheet.showModal();
  $(".sheet").scrollTop = 0;
}
$("#quote").onclick = $("#review").onclick = quote;
$("#dismiss").onclick = () => sheet.close();
sheet.onclick = (e) => {
  if (e.target === sheet && e.clientX < sheet.getBoundingClientRect().left)
    sheet.close();
};
$("#notes").oninput = update;
const supportPicker = $("#supportCase");
for (const item of supportCases)
  supportPicker.add(new Option(item.name, item.name));
function openCase() {
  demo(supportCases[supportPicker.selectedIndex].start);
}
supportPicker.onchange = () => {
  openCase();
  if (chosen.has(3)) {
    $("#option-3").value = supportPicker.value;
    update();
  }
};
$(".checks").onchange = (e) => {
  if (e.target.id === "option-3" && e.target.selectedIndex > 0) {
    supportPicker.value = e.target.value;
    if (selected === 3) openCase();
  }
  if (e.target.matches("select")) update();
  else toggle(Number(e.target.value));
};
all(".tabs").forEach((el) =>
  Array.from(el.children).forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i === space) return;
        space = i;
        camera?.build(i);
        focusPoint(-1);
        clickTone(385);
      }),
  ),
);
function clickTone(freq = 360) {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 0.12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.065, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.17);
}
$("#audio").onclick = async function () {
  if (audio?.state === "running") {
    await audio.suspend();
    this.innerHTML = svg("mute");
    this.setAttribute("aria-label", "Activar sonido");
    return;
  }
  audio ??= new AudioContext();
  await audio.resume();
  clickTone();
  this.innerHTML = svg("sound");
  this.setAttribute("aria-label", "Silenciar");
};
function showPhoto(i) {
  step = i;
  frames.forEach((frame, index) => {
    frame.style.opacity = i === index ? 1 : 0;
  });
  setStory(i);
}
function setStory(i) {
  const [title, desc, label, alt] = stories[i];
  const story = $("#story");
  const changed = step !== i;
  step = i;
  story.classList.toggle("home", !i);
  story.innerHTML =
    "<h1>" +
    title +
    "</h1>" +
    (i
      ? "<p>" +
        desc +
        '</p><div class="actions"><button id="try">' +
        (options.has(i) ? alt : label) +
        '</button><button class="add" data-add="' +
        (i - 1) +
        '"></button></div>'
      : '<button class="enter">' + svg("arr") + "Entra por el lente</button>");
  if (changed && !reduced.matches)
    story.animate(
      [
        { opacity: 0, translate: "0 14px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 360, easing: "ease-out" },
    );
  if (!i) $(".enter").onclick = () => goInside();
  else {
    $("#try").onclick = function () {
      if (i === 4) return goInside(3);
      if (options.has(i)) options.delete(i);
      else options.add(i);
      frames[i].classList.toggle(i === 1 ? "infra" : "show", options.has(i));
      this.setAttribute("aria-pressed", options.has(i));
      this.textContent = options.has(i) ? alt : label;
      clickTone(610);
    };
    if (i < 4) $("#try").setAttribute("aria-pressed", options.has(i));
    $(".add").onclick = () => toggle(i - 1);
  }
  all("[data-step]").forEach((b) =>
    b.setAttribute("aria-current", Number(b.dataset.step) === i),
  );
  $("#prev").disabled = i === 0;
  $("#next").setAttribute("aria-label", "Entrar a la maqueta");
  $("#next").innerHTML = svg("arr");
  if (i) clickTone(420 + i * 32);
  update();
}
const film = $("#film"),
  room = $("#model"),
  header = $("header");
const initialView = new URLSearchParams(location.search).get("vista");
// Mantener los enlaces a servicios compartidos antes del recorrido 3D.
const sections = new Map([
  ["#seguridad", 0],
  ["#wifi", 1],
  ["#starlink", 2],
  ["#soporte", 3],
  ["#hogar", 8],
  ["#pc", 9],
]);
let request =
    new Map([
      ["camara", 0],
      ["soporte", 3],
      ["hogar", 8],
      ["pc", 9],
    ]).get(initialView) ?? -1,
  transition = 0,
  first = true;
const goInside = (index = -1) => {
  if (model || sheet.open || film.inert) return;
  request = index;
  location.hash = "espacio";
};
rail.onclick = () => goInside(step - 1);
all("[data-open]").forEach(
  (b) => (b.onclick = () => goInside(Number(b.dataset.open))),
);
all("[data-step]").forEach(
  (b) => (b.onclick = () => showPhoto(Number(b.dataset.step))),
);
$("#next").onclick = () => goInside(step - 1);
$("#prev").onclick = () => showPhoto(0);
// El recorrido manual conserva su posición mientras no llegue otro gesto.
let scrub = null,
  gesture = null,
  settledAt = -Infinity;
const controls = $("#scrub");
function glideTo(target) {
  if (!scrub) return;
  scrub.target = target;
  scrub.wake?.();
}
$("#land").onclick = () => glideTo(1);
$("#rewind").onclick = () => glideTo(0);
function nudge(delta, touch = false) {
  if (sheet.open || !delta) return false;
  if (model && !scrub) {
    if (room.inert) return false;
    if (selected === 0 && phase === 0 && delta > 0) {
      guest = false;
      demo(3);
    }
    if (selected === 0 && phase >= 3) {
      return seekVisit(
        delta /
          (touch
            ? innerHeight * 0.68
            : Math.min(1460, Math.max(960, innerHeight * 1.36))),
      );
    }
    return false;
  }
  if (!scrub) {
    if (delta <= 0 || film.inert) return false;
    if (reduced.matches) {
      goInside(step - 1);
      return true;
    }
    scrub = { target: 0, wake: null };
    request = step - 1;
    route(true);
  }
  const range = touch
    ? Math.max(235, innerHeight * 0.53)
    : Math.min(950, Math.max(520, innerHeight * 0.86));
  glideTo(Math.min(1, Math.max(0, scrub.target + delta / range)));
  return true;
}
window.addEventListener(
  "wheel",
  (e) => {
    if (sheet.open || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
      return;
    const dy =
      e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1);
    if (
      performance.now() - settledAt < 290 &&
      dy > 0 &&
      model &&
      selected === -1
    ) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (
      e.target.closest?.("#info") &&
      $("#info").scrollHeight > $("#info").clientHeight + 1 &&
      model &&
      !scrub
    )
      return;
    if (nudge(dy)) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  { passive: false, capture: true },
);
window.addEventListener(
  "touchstart",
  (e) => {
    const touch = e.touches[0];
    gesture =
      e.touches.length === 1 &&
      !sheet.open &&
      (!model || scrub || e.target.closest("#stage"))
        ? { x: touch.clientX, y: touch.clientY, active: false }
        : null;
  },
  { passive: true, capture: true },
);
window.addEventListener(
  "touchmove",
  (e) => {
    if (!gesture || e.touches.length !== 1) {
      gesture = null;
      return;
    }
    const p = e.touches[0],
      dy = gesture.y - p.clientY;
    if (
      !gesture.active &&
      (Math.abs(dy) < 7 || Math.abs(p.clientX - gesture.x) > Math.abs(dy))
    )
      return;
    if (nudge(dy, true)) {
      if (e.cancelable) e.preventDefault();
      gesture.y = p.clientY;
      gesture.active = true;
    }
  },
  { passive: false, capture: true },
);
window.addEventListener(
  "touchend",
  () => {
    gesture = null;
  },
  { passive: true },
);
window.addEventListener(
  "touchcancel",
  () => {
    gesture = null;
  },
  { passive: true },
);
window.addEventListener(
  "keydown",
  (e) => {
    if (!scrub) return;
    if (["Escape", "Home", "ArrowUp", "PageUp"].includes(e.key)) glideTo(0);
    else if (["Enter", " ", "ArrowDown", "PageDown", "End"].includes(e.key))
      glideTo(1);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true,
);
function markers(visible) {
  $("#pins").hidden = !visible;
  $("#help").textContent = visible
    ? "Toca un punto para probar el equipo."
    : "Pulsa el ojo para mostrar los equipos.";
  const button = $("#clean");
  button.innerHTML = svg(visible ? "eye" : "eye-off");
  button.title = visible ? "Ocultar puntos" : "Mostrar puntos";
  button.setAttribute("aria-label", button.title);
  button.setAttribute("aria-pressed", !visible);
  camera?.markers?.(visible);
}
$("#clean").onclick = () => markers($("#pins").hidden);
let phase = 0,
  entranceTimer = 0,
  playback = 0,
  guest = false;
let lensZoom;
function cancelVisit() {
  clearTimeout(entranceTimer);
  cancelAnimationFrame(playback);
  playback = 0;
  delete $("#feedback").dataset.points;
  lensZoom?.cancel();
  lensZoom = null;
}
function goLive() {
  if (selected !== 0 || phase !== 0 || room.inert) return;
  if (!reduced.matches)
    lensZoom = ($("canvas").hidden ? $("#still") : $("canvas")).animate(
      [{ transform: "scale(1)" }, { transform: "scale(2.9)", opacity: 0.35 }],
      {
        delay: 840,
        duration: 360,
        easing: "cubic-bezier(.55,0,.93,.5)",
        fill: "forwards",
      },
    );
  entranceTimer = setTimeout(() => {
    if (!sheet.open && selected === 0 && phase === 0) demo(3);
    else lensZoom?.cancel();
  }, 1150);
}
let scanTime = 0,
  scanTarget = 0,
  finishing = false,
  lastFrame = 0;
const scanEpsilon = 0.004;
function seekVisit(delta, finish = false) {
  if (phase !== 3) {
    if (delta > 0) return false;
    guest = phase === 5;
    demo(3, scanDuration);
  }
  if (finishing) scanTarget = scanTime;
  finishing = finish;
  scanTarget = Math.max(
    0,
    Math.min(scanDuration, scanTarget + delta * scanDuration),
  );
  if (scanDuration - scanTarget < scanEpsilon) scanTarget = scanDuration;
  if (scanTarget < scanEpsilon) scanTarget = 0;
  if (!playback) {
    lastFrame = performance.now();
    playback = requestAnimationFrame(advanceScan);
  }
  return true;
}
function showScan() {
  const count = drawScan(scanTime, guest, reduced.matches);
  const feedback = $("#feedback");
  const status =
    scanTime === 0
      ? trials[0][3].status
      : scanTime < comparisonStart
        ? "Puntos"
        : scanTarget === scanDuration
          ? "Comparando perfil…"
          : "Desliza para comparar";
  if (feedback.textContent !== status) feedback.textContent = status;
  if (scanTime > 0 && scanTime < comparisonStart)
    feedback.dataset.points = count + " / " + pointCount;
  else delete feedback.dataset.points;
}
// Sin gesto pendiente se conserva el último fotograma y se suspende el dibujo.
function advanceScan(now) {
  playback = 0;
  if (selected !== 0 || phase !== 3) return;
  const dt = Math.max(0, Math.min(70, now - lastFrame));
  lastFrame = now;
  if (!sheet.open && !document.hidden) {
    const d = scanTarget - scanTime;
    const step = Math.min(
      Math.abs(d) * (1 - Math.exp(-dt / 82)),
      dt * (finishing ? 0.0025 : 0.006),
    );
    scanTime =
      reduced.matches || Math.abs(d) < scanEpsilon
        ? scanTarget
        : scanTime + Math.sign(d) * step;
    // Al invertir el gesto, el primer fotograma puede tener dt = 0.
    if (scanTime === scanDuration && scanTarget === scanDuration) {
      demo(guest ? 5 : 4);
      clickTone(guest ? 230 : 680);
      return;
    }
    showScan();
  }
  if (scanTime !== scanTarget) playback = requestAnimationFrame(advanceScan);
}
function demo(next, startAt = 0) {
  if (selected < 0) return;
  cancelVisit();
  const wasLive = room.classList.contains("watching");
  phase = next;
  const live = selected === 0 && phase >= 3;
  room.classList.toggle("watching", live);
  $("#night").hidden = live;
  room.classList.toggle("known", live && phase === 4);
  room.classList.toggle("unknown", live && phase === 5);
  if (live && !wasLive && !reduced.matches)
    $("#stage").animate([{ opacity: 0.22 }, { opacity: 1 }], {
      duration: 340,
      easing: "ease-out",
    });
  const point = trials[selected][phase];
  $("#explain").textContent = point.note;
  $("#feedback").textContent = point.status;
  $("#feedback").classList.toggle("alert", !!point.warn);
  $("#feedback").classList.toggle(
    "active",
    (point.index ?? phase) > 0 && !point.warn,
  );
  $("#operate").setAttribute(
    "aria-label",
    point.label + " · " + services[selected].name,
  );
  $("#run").textContent = point.label;
  $("#other").hidden = !point.alt;
  if (point.alt) $("#other").textContent = point.alt[0];
  camera?.focus(selected, phase);
  if (live) {
    if (phase === 3) {
      scanTime = scanTarget = startAt;
      finishing = false;
      if (scanTime < scanDuration) showScan();
    } else {
      drawScan(scanDuration, phase === 5, reduced.matches);
    }
  }
}
function advance() {
  if (selected < 0) return;
  if (selected === 0) {
    if (phase === 3) {
      seekVisit(1, true);
      return;
    }
    if (phase === 4 || phase === 5) {
      guest = phase === 4;
      demo(3);
      clickTone();
      return;
    }
    guest = false;
  }
  const next =
    trials[selected][phase].next ?? (phase + 1) % trials[selected].length;
  demo(next);
  clickTone(trials[selected][phase].warn ? 210 : 540);
}
function focusPoint(i) {
  cancelVisit();
  guest = false;
  room.classList.remove("watching", "known", "unknown");
  const previous = selected;
  selected = i;
  const viewing = i !== -1;
  if (viewing) markers(true);
  room.classList.toggle("closeup", viewing);
  room.classList.toggle("supporting", i === 3);
  supportPicker.hidden = i !== 3;
  $("#intro").hidden = viewing;
  $("#pins").hidden =
    viewing || $("#clean").getAttribute("aria-pressed") === "true";
  $("#detail").hidden = $("#operate").hidden = $("#pick").hidden = !viewing;
  $("#clean").hidden = viewing;
  $("#night").hidden = false;
  $("#spin").hidden = $("#dragHint").hidden = viewing || $("canvas").hidden;
  $("canvas").tabIndex = viewing ? -1 : 0;
  if (viewing) {
    $("#detail h2").textContent = services[i].name;
    $("#number").textContent = tour.indexOf(i) + 1 + " / " + tour.length;
    $("#info").scrollTop = 0;
    $("#include").dataset.add = i;
    if (i === 3) openCase();
    else demo(0);
    goLive();
    if (!room.inert) $("#detail h2").focus({ preventScroll: true });
  } else {
    phase = 0;
    camera?.focus(-1);
    if (previous >= 0 && !room.inert && !$("#pins").hidden)
      pins[previous].focus({ preventScroll: true });
  }
  update();
}
$("#return").onclick = () => focusPoint(-1);
$("#run").onclick = $("#operate").onclick = advance;
$("#other").onclick = () => {
  demo(trials[selected][phase].alt[1]);
  $("#run").focus({ preventScroll: true });
  clickTone(215);
};
$("#include").onclick = () => {
  if (selected === 3 && !chosen.has(3))
    $("#option-3").value = supportPicker.value;
  toggle(selected);
};
$("#earlier").onclick = () => focusPoint(adjacent(-1));
$("#later").onclick = () => focusPoint(adjacent(1));
$("#night").onclick = function () {
  dark = !dark;
  applyTheme();
  camera?.night(dark);
  this.innerHTML = svg(dark ? "sun" : "moon");
  this.setAttribute("aria-label", dark ? "Ver de día" : "Ver de noche");
};
$("#spin").onclick = () => camera?.rotate(-Math.PI / 4);
function applyTheme() {
  document.body.className = model ? (dark ? "night" : "light") : "";
  $("meta[name=theme-color]").content = model && !dark ? "#f5f5f8" : "#061225";
}
function stillView() {
  const still = $("#still");
  $("canvas").hidden = true;
  still.hidden = false;
  $("#spin").hidden = true;
  $("#dragHint").hidden = true;
  const redraw = () => {
    const picture =
      (still.dataset.test ? "test-" + still.dataset.test : "space" + space) +
      (dark ? "-night" : "");
    still.src =
      window.embeddedStills?.[picture] || "./media/" + picture + ".webp";
    if (still.dataset.test) return;
    const w = Math.min(still.clientWidth, still.clientHeight * 1.35),
      h = w / 1.35;
    const loc = [
      [0.429, 0.525],
      [0.325, 0.41],
      [0.753, 0.331],
      [0.616, 0.359],
      [0.102, 0.561],
      [0.694, 0.65],
      [0.508, 0.611],
      [0.57, 0.755],
      [0.37, 0.505],
      [0.656, 0.396],
    ];
    const coords = loc.map(([x, y]) => ({
      x: still.clientWidth / 2 + (x - 0.5) * w,
      y: still.clientHeight / 2 + (y - 0.5) * h,
    }));
    layoutPins(pins, coords, still.clientWidth, still.clientHeight);
  };
  new ResizeObserver(redraw).observe(still);
  redraw();
  return {
    build: redraw,
    night: redraw,
    focus(i, value = 0) {
      if (i < 0) {
        delete still.dataset.test;
        still.alt = "Vista de la maqueta";
        redraw();
        return;
      }
      if (i === 0 && value >= 3) return;
      still.alt = trials[i][value].status;
      still.dataset.test = i + "-" + value;
      redraw();
    },
    rotate() {},
    wake: redraw,
  };
}
async function prepare() {
  if (!loading) {
    room.hidden = false;
    // Calentar el primer fotograma sin mostrar elementos que todavía no se pueden pulsar.
    loading = (async () => {
      try {
        const { mount } = await import("./diorama.js");
        await $("#materials").decode();
        camera = mount($("#stage"), pins, reduced);
        camera.build(space);
        camera.night(dark);
        camera.focus(selected);
      } catch (e) {
        console.warn("Vista estática", e.message);
        camera = stillView();
        await $("#still")
          .decode()
          .catch(() => {});
      }
      await new Promise(requestAnimationFrame);
    })();
  }
  return loading;
}
const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
function lensBounds() {
  const frame = frames[0],
    img = frame.firstElementChild;
  const w = frame.clientWidth,
    h = frame.clientHeight,
    scale = Math.max(w / 1672, h / 941);
  const anchor = parseFloat(getComputedStyle(img).objectPosition) / 100;
  return {
    x: (w - 1672 * scale) * anchor + 1096 * scale,
    y: (h - 941 * scale) * 0.5 + 462 * scale,
    r: 192 * scale,
  };
}
function travel(id, reverse) {
  return new Promise((done) => {
    const start = performance.now(),
      duration = reverse ? 1070 : 1780;
    const drive = scrub;
    let progress = 0,
      previous = start,
      queued = false;
    const schedule = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(render);
      }
    };
    if (drive) {
      drive.wake = schedule;
      controls.hidden = false;
    }
    const { x, y, r } = lensBounds(),
      edge = Math.hypot(
        Math.max(x, innerWidth - x),
        Math.max(y, innerHeight - y),
      );
    const rect = $("#stage").getBoundingClientRect();
    const xOffset = x - rect.left - rect.width / 2,
      yOffset = y - rect.top - rect.height / 2;
    const hero = frames[0],
      iris = $("#iris"),
      stage = $("#stage");
    hero.style.setProperty(
      "transform-origin",
      x + "px " + y + "px",
      "important",
    );
    function render(now) {
      queued = false;
      if (id !== transition) {
        done();
        return;
      }
      let finish = false;
      if (drive) {
        const dt = Math.min(50, Math.max(1, now - previous));
        previous = now;
        const dest =
          drive.target > 0.935 ? 1 : drive.target < 0.035 ? 0 : drive.target;
        const diff = dest - progress;
        progress +=
          Math.sign(diff) *
          Math.min(Math.abs(diff) * (1 - Math.exp(-dt / 104)), dt / 1020);
        if (Math.abs(dest - progress) < 0.0009) {
          progress = dest;
          finish = dest === 1 || dest === 0;
        }
        controls.style.setProperty("--progress", progress);
        if (!finish && (progress !== dest || (dest === 0 && now - start < 230)))
          schedule();
        if (finish && dest === 0 && now - start < 230) {
          finish = false;
          schedule();
        }
      } else {
        progress = Math.max(0, Math.min(1, (now - start) / duration));
        finish = progress >= 1;
        if (!finish) schedule();
      }
      const t = reverse ? 1 - progress : progress;
      const enter = smooth(t / 0.7),
        settle = smooth((t - 0.22) / 0.71);
      const radius = r * 0.86 + (edge - r * 0.86) * enter;
      hero.style.transform = "scale(" + (1 + enter * 4.6) + ")";
      room.style.clipPath =
        "circle(" + radius + "px at " + x + "px " + y + "px)";
      room.style.opacity = smooth((t - 0.084) / 0.131);
      iris.style.cssText =
        "width:" +
        radius * 2 +
        "px;height:" +
        radius * 2 +
        "px;left:" +
        x +
        "px;top:" +
        y +
        "px;opacity:" +
        Math.sin(enter * Math.PI) * 0.86;
      const distance = 1 - settle;
      if (!camera?.passage)
        stage.style.transform =
          "translate3d(" +
          xOffset * distance +
          "px," +
          yOffset * distance +
          "px,0) scale(" +
          (1 + distance * 0.48) +
          ")";
      camera?.passage?.(distance, xOffset, yOffset);
      const copy = smooth((t - 0.83) / 0.17);
      room.style.setProperty("--copy", copy);
      film.style.setProperty("--copy", 1 - smooth(t / 0.2));
      header.style.opacity = 1 - smooth(t / 0.22) + copy;
      document.body.className = t > 0.28 ? (dark ? "night" : "light") : "";
      if (finish) done(drive && progress === 0 ? "retreat" : "arrive");
    }
    schedule();
  });
}
function clearTravel() {
  room.classList.remove("flying");
  $("#iris").removeAttribute("style");
  frames[0].style.removeProperty("transform");
  frames[0].style.removeProperty("transform-origin");
  $("#stage").style.removeProperty("transform");
  room.style.removeProperty("clip-path");
  room.style.removeProperty("--copy");
  room.style.removeProperty("opacity");
  film.style.removeProperty("--copy");
  header.style.removeProperty("opacity");
  camera?.passage?.(0);
}
function refreshNav() {
  $("#switch").href = model ? "#lente" : "#espacio";
  $("#switch").innerHTML = model
    ? svg("lens") + " Volver al lente"
    : svg("cube") + " Maqueta 3D";
  document.title =
    "ACSECURECCS · " + (model ? "Tu espacio en 3D" : "Por el lente");
  applyTheme();
}
async function route(manual = false) {
  if (!manual) {
    scrub?.wake?.();
    scrub = null;
    controls.hidden = true;
  }
  const id = ++transition,
    direct = first,
    previous = model;
  first = false;
  const section = sections.get(location.hash);
  model = manual || location.hash === "#espacio" || section !== undefined;
  const point = section ?? request;
  request = -1;
  if (sheet.open) sheet.close();
  film.inert = room.inert = header.inert = true;
  clearTravel();
  if (!model && selected >= 0) focusPoint(-1);
  if (!model || direct) showPhoto(0);
  if (model) {
    film.setAttribute("aria-busy", "true");
    await prepare();
    if (id !== transition) return;
    markers(true);
    focusPoint(point);
    camera.wake();
  }
  if (id !== transition) return;
  film.removeAttribute("aria-busy");
  const animate = !direct && !reduced.matches && previous !== model && camera;
  if (animate) {
    room.classList.add("flying");
    clickTone(model ? 540 : 270);
    film.hidden = false;
    if (step > 0) showPhoto(0);
    room.classList.remove("waiting");
    room.style.opacity = model ? 0 : 1;
    refreshNav();
    const landing = await travel(id, !model);
    if (id !== transition) return;
    clearTravel();
    if (manual) {
      scrub = null;
      controls.hidden = true;
      if (landing === "retreat") {
        model = false;
        focusPoint(-1);
        showPhoto(0);
      } else {
        settledAt = performance.now();
        history.pushState(null, "", "#espacio");
      }
    }
  }
  refreshNav();
  room.classList.toggle("waiting", !model);
  film.hidden = model;
  film.inert = model;
  room.inert = !model;
  header.inert = false;
  if (model && selected === 0) goLive();
  if (!model && location.hash === "#contacto") quote();
  if (!direct) {
    const target = model
      ? selected === -1
        ? $("#intro h1")
        : $("#detail h2")
      : $("#story h1");
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  if (!model && !loading) {
    if (window.requestIdleCallback)
      requestIdleCallback(prepare, { timeout: 950 });
    else setTimeout(prepare, 180);
  }
}
$("#switch").onclick = (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (!model) {
    e.preventDefault();
    goInside(step - 1);
  }
};
$("#brand").onclick = () => {
  if (model) location.hash = "lente";
  else showPhoto(0);
};
window.onhashchange = () => route();
window.addEventListener("keydown", (e) => {
  if (
    sheet.open ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    e.repeat ||
    e.target.closest?.("select") ||
    header.inert
  )
    return;
  if (model) {
    if (selected === 0 && phase >= 3 && !room.inert) {
      const stepByKey = {
        ArrowDown: 0.1,
        ArrowUp: -0.1,
        PageDown: 0.25,
        PageUp: -0.25,
        Home: -1,
        End: 1,
      };
      if (Object.hasOwn(stepByKey, e.key)) {
        e.preventDefault();
        seekVisit(stepByKey[e.key]);
        return;
      }
    }
    if (e.key === "Escape") {
      if (selected >= 0) focusPoint(-1);
      else location.hash = "lente";
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      if (selected >= 0) focusPoint(adjacent(e.key === "ArrowLeft" ? -1 : 1));
      else camera?.rotate(e.key === "ArrowLeft" ? -0.35 : 0.35);
  } else if (
    ["ArrowDown", "ArrowRight", "PageDown", "End"].includes(e.key) ||
    (["Enter", " "].includes(e.key) && !e.target.closest("a,button"))
  ) {
    e.preventDefault();
    goInside(step - 1);
  } else if (["Escape", "Home", "ArrowUp", "PageUp"].includes(e.key))
    showPhoto(0);
});
room.classList.add("waiting");
update();
route();
