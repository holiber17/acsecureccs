// Superficie 3D genérica, sin cámara, fotos ni datos de la visita.
import { vertices, triangles } from "./mesh.js";
export const scanDuration = 4.4,
  pointCount = vertices.length;
const canvas = document.getElementById("scanner"),
  clock = document.getElementById("timecode");
const ctx = canvas.getContext("2d");
const project = vertices.map(() => [0, 0, 0]);
const visible = new Uint8Array(vertices.length);
// El contorno, los ojos y la boca orientan al visitante antes del primer gesto.
const anchors = new Set([
  10, 67, 297, 54, 284, 162, 389, 34, 264, 227, 447, 132, 361, 58, 288, 172,
  397, 150, 379, 176, 400, 152, 105, 334, 107, 336, 33, 133, 159, 145, 362, 263,
  386, 374, 168, 195, 1, 98, 327, 61, 291, 0, 17,
]);
// Orden fijo sobre la geometría original. El giro no altera el barrido.
const rank = new Uint16Array(pointCount);
const order = vertices
  .map(([x, y], i) => ({
    i,
    level: y - 0.045 * Math.abs(x) + 0.29 * Math.sin(i * 37),
  }))
  .sort((a, b) => b.level - a.level);
let pending = 0;
for (const { i } of order) {
  if (!anchors.has(i)) pending++;
  rank[i] = pending;
}
const connectSpan = 14,
  glowSpan = 26;
export const comparisonStart = (scanDuration * pending) / (pending + glowSpan);
const edges = new Map();
const faces = triangles.map(([a, b, c]) => {
  const sides = [
    [a, b],
    [b, c],
    [c, a],
  ].map(([i, j]) => {
    const key = Math.min(i, j) * vertices.length + Math.max(i, j);
    if (!edges.has(key)) {
      if (rank[i] > rank[j]) [i, j] = [j, i];
      edges.set(key, { i, j, visible: 0 });
    }
    return edges.get(key);
  });
  return { a, b, c, sides };
});
const ease = (f) => {
  const u = Math.max(0, Math.min(f, 1));
  return u * u * (3 - 2 * u);
};
const theme = {
  scan: [99, 220, 255],
  verified: [57, 255, 129],
  alert: [255, 180, 86],
};
function color(rgb, alpha) {
  return "rgba(" + rgb.join(",") + "," + alpha + ")";
}

function projectMesh(t, guest) {
  const yaw =
    0.29 *
    Math.sin(2 * Math.PI * t) *
    Math.sin(Math.PI * t) ** 0.7 *
    (guest ? -1 : 1);
  const tilt = 0.044 * Math.sin(Math.PI * t);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cx = Math.cos(tilt),
    sx = Math.sin(tilt);
  for (let i = 0; i < vertices.length; i++) {
    const [x, y, z] = vertices[i];
    const vx = x * cy + (z - 2.8) * sy,
      vy = y + 0.58,
      vz = (z - 2.8) * cy - x * sy;
    const depth = vz * cx + vy * sx;
    const k = 36 / (1 - depth / 55);
    const p = project[i];
    p[0] = vx * k + 61 * sy;
    p[1] = -(vy * cx - vz * sx) * k;
    p[2] = depth;
  }
  visible.fill(0);
  for (const e of edges.values()) e.visible = 0;
  for (const face of faces) {
    const a = project[face.a],
      b = project[face.b],
      c = project[face.c];
    if ((b[0] - a[0]) * (c[1] - a[1]) >= (b[1] - a[1]) * (c[0] - a[0]))
      continue;
    for (const e of face.sides) e.visible++;
    visible[face.a] = visible[face.b] = visible[face.c] = 1;
  }
}
function brackets(rgb) {
  ctx.strokeStyle = color(rgb, 0.83);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(242 * x, 355 * y);
      ctx.lineTo(288 * x, 355 * y);
      ctx.quadraticCurveTo(329 * x, 355 * y, 329 * x, 314 * y);
      ctx.lineTo(329 * x, 267 * y);
      ctx.stroke();
    }
}
function surface(rgb, cursor, complete) {
  // Cada arista nace del punto más antiguo al llegar el segundo extremo.
  for (const border of [false, true]) {
    ctx.beginPath();
    for (const edge of edges.values()) {
      if (!edge.visible || (edge.visible === 1) !== border) continue;
      const age = cursor - rank[edge.j];
      if (age <= 0) continue;
      const length = ease(age / connectSpan);
      const a = project[edge.i],
        b = project[edge.j];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(a[0] + (b[0] - a[0]) * length, a[1] + (b[1] - a[1]) * length);
    }
    ctx.strokeStyle = color(rgb, border ? 0.91 : complete ? 0.72 : 0.52);
    ctx.lineWidth = border ? 2.9 : complete ? 1.92 : 1.68;
    ctx.stroke();
  }
  // El destello depende del avance, incluso al recorrer la malla en sentido inverso.
  const hot = new Path2D(),
    normal = new Path2D(),
    bloom = new Path2D();
  for (let i = 0; i < project.length; i++) {
    const age = cursor - rank[i];
    if (!visible[i] || (age < 0 && !anchors.has(i))) continue;
    const [x, y, z] = project[i];
    const light = age < 0 ? 0 : 1 - ease(age / glowSpan);
    const guide = anchors.has(i) ? 1 - ease(age / 24) : 0;
    const growth = anchors.has(i) ? 1 : ease((age + 1) / 4);
    const size = (2.8 + z * 0.16 + light * 2.2 + guide * 2.4) * growth;
    const path = light > 0.36 || (!complete && z > 3 && !guide) ? hot : normal;
    path.moveTo(x + size, y);
    path.arc(x, y, size, 0, Math.PI * 2);
    if (light > 0.3 || guide || i % 9 === 0) {
      bloom.moveTo(x + size * 2.3, y);
      bloom.arc(x, y, size * 2.3, 0, Math.PI * 2);
    }
  }
  ctx.fillStyle = color(rgb, 0.12);
  ctx.fill(bloom);
  ctx.fillStyle = color(rgb, 0.98);
  ctx.fill(normal);
  ctx.fillStyle = "#effffd";
  ctx.fill(hot);
}

export function drawScan(seconds, guest, still = false) {
  const complete = seconds >= scanDuration;
  const stage = complete
    ? guest
      ? "alert"
      : "verified"
    : seconds >= comparisonStart
      ? "processing"
      : "scan";
  if (canvas.dataset.stage !== stage) canvas.dataset.stage = stage;
  const t = Math.min(1, seconds / scanDuration);
  const cursor = (pending + glowSpan) * t;
  const rgb = complete ? (guest ? theme.alert : theme.verified) : theme.scan;
  const value =
    (guest ? "22:23:" : "22:14:") +
    String((guest ? 34 : 7) + Math.floor(seconds)).padStart(2, "0");
  if (clock.textContent !== value) clock.textContent = value;
  ctx.setTransform(1, 0, 0, 1, 400, 400);
  ctx.clearRect(-400, -400, 800, 800);
  projectMesh(still ? 0 : t, guest);
  brackets(rgb);
  surface(rgb, cursor, complete);
  return anchors.size + Math.min(pending, Math.floor(cursor));
}
