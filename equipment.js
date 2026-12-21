import * as T from "three";
import { RoundedBoxGeometry } from "./lib/rounded.js";
import { supportSteps } from "./support.js";
import { connectedHome, assemblePC } from "./systems.js";

const chalk = 0xf4f4ef,
  black = 0x11192a,
  blue = 0x2d78ff,
  mint = 0x12f5be,
  red = 0xff412b;
const vec = (...p) => new T.Vector3(...p);
const basic = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  });
const satin = (color, roughness = 0.48) =>
  new T.MeshStandardMaterial({ color, roughness });
function mesh(parent, shape, material, x, y, z) {
  const part = new T.Mesh(shape, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
function group(parent, ...p) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(...p);
  return g;
}
function block(g, m, x, y, z, w, h, d, r = 0) {
  return mesh(
    g,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
function disc(g, m, x, y, z, r, h, front = false) {
  const c = mesh(g, new T.CylinderGeometry(r, r, h, 56), m, x, y, z);
  if (front) c.rotation.x = Math.PI / 2;
  return c;
}
function screen(g, w, h, x, y, z, px = 768) {
  const panel = document.createElement("canvas");
  panel.width = px;
  panel.height = Math.round((px * h) / w);
  const tex = new T.CanvasTexture(panel);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const target = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex }),
    x,
    y,
    z,
  );
  const ctx = panel.getContext("2d");
  return (paint) => {
    ctx.save();
    paint(ctx, px, panel.height);
    ctx.restore();
    tex.needsUpdate = true;
    return target;
  };
}
function fan(g, top, corners, color) {
  const positions = [];
  for (let i = 0; i < 4; i++)
    positions.push(...top, ...corners[i], ...corners[(i + 1) % 4]);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const sides = mesh(g, geo, basic(color, 0.18), 0, 0, 0);
  const edge = new T.LineLoop(
    new T.BufferGeometry().setFromPoints(corners.map((v) => vec(...v))),
    new T.LineBasicMaterial({ color }),
  );
  g.add(edge);
  return sides;
}
function band(g, m, a, b, r) {
  const v = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5);
  const line = disc(g, m, mid.x, mid.y, mid.z, r, v.length());
  line.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
  return line;
}
export function equipment(scene) {
  const root = group(scene, 0, 0, 0),
    shell = satin(chalk),
    ink = satin(black, 0.32),
    silver = satin(0x969ea8),
    rubber = satin(0x303746);
  const azure = basic(blue),
    white = basic(0xffffff);
  // Cabezal orientable. El pivote queda detrás del objetivo.
  const joint = group(root, 0.15, 2.156, 2.54),
    camera = group(joint, 0, 0, 0.095);
  camera.rotation.x = 0.36;
  block(camera, shell, 0, 0, 0, 0.296, 0.245, 0.316, 0.066);
  block(camera, ink, 0, 0, 0.155, 0.264, 0.217, 0.039, 0.053);
  block(camera, shell, 0, 0.1, 0.02, 0.304, 0.06, 0.354, 0.03);
  for (const [radius, z, m] of [
    [0.09, 0.175, rubber],
    [0.078, 0.181, ink],
    [0.062, 0.189, silver],
    [0.056, 0.194, ink],
    [0.042, 0.199, satin(0x19366a, 0.11)],
    [0.033, 0.203, satin(0x080e1d, 0.17)],
  ]) {
    disc(camera, m, 0, -0.011, z, radius, 0.01, true);
  }
  disc(camera, basic(0x749ee7), -0.014, 0.002, 0.209, 0.008, 0.003, true);
  for (let i = -1; i <= 1; i += 2)
    for (let j = -1; j <= 1; j += 2)
      disc(
        camera,
        j === 1 ? white : silver,
        i * 0.099,
        j * 0.042 - 0.01,
        0.179,
        0.011,
        0.009,
        true,
      );
  for (let i = 0; i < 6; i++)
    block(
      camera,
      rubber,
      0.148,
      0.049,
      0.057 - i * 0.023,
      0.003,
      0.038,
      0.009,
      0.001,
    );
  const gateView = group(root, 0, 0, 0);
  fan(
    gateView,
    [-0.055, 2.067, 2.685],
    [
      [-4.57, 0.04, 3.98],
      [-1.62, 0.04, 3.98],
      [-1.66, 0.04, 2.96],
      [-3.98, 0.04, 2.65],
    ],
    0x1955ff,
  );
  // Puntos de red y frentes de onda superpuestos al plano.
  function router(x, y, z) {
    const node = group(root, x, y, z);
    disc(node, shell, 0, 0, 0, 0.165, 0.317);
    disc(node, silver, 0, -0.164, 0, 0.161, 0.013);
    disc(node, ink, 0, -0.177, 0, 0.149, 0.016);
    disc(node, shell, 0, 0.159, 0, 0.157, 0.006);
    for (let j = 0; j < 46; j++) {
      const a = (2 * Math.PI * j) / 46;
      block(
        node,
        rubber,
        Math.sin(a) * 0.165,
        -0.11,
        Math.cos(a) * 0.165,
        0.006,
        0.033,
        0.002,
      ).rotation.y = a;
    }
    for (let j = 0; j < 3; j++)
      disc(
        node,
        azure,
        0.01,
        0.002 + j * 0.015,
        0.165,
        0.004 + j * 0.0004,
        0.004,
        true,
      );
    disc(node, azure, 0.01, 0.05, 0.165, 0.006, 0.004, true);
    return node;
  }
  router(-3.06, 1.126, 0.05);
  const second = router(1.784, 1.245, -1.385);
  block(second, shell, 0, -0.201, 0, 0.369, 0.046, 0.381, 0.022);
  block(second, silver, 0.129, -0.272, 0, 0.048, 0.114, 0.16, 0.012);
  const signals = [
    [-3.06, 1.126, 0.05],
    [1.784, 1.245, -1.385],
  ].map(([x, y, z], i) => {
    const network = group(root, x, y, z);
    const color = i ? 0x00b986 : 0x087bff;
    for (const [radius, opacity] of [
      [3.36, 0.24],
      [0.18, 0.93],
    ]) {
      const fill = basic(color, opacity);
      fill.depthTest = false;
      const area = mesh(
        network,
        new T.CircleGeometry(radius, 112),
        fill,
        0,
        0,
        0,
      );
      area.renderOrder = 5;
      area.rotation.x = -Math.PI / 2;
    }
    for (let j = 0; j < 4; j++) {
      const m = basic(color, 0.9);
      m.depthTest = false;
      const loop = mesh(network, new T.RingGeometry(0.968, 1, 112), m, 0, 0, 0);
      loop.renderOrder = 6;
      loop.rotation.x = -Math.PI / 2;
    }
    return network;
  });
  // Ruta ilustrativa entre el panel y el cielo. El bloque corta físicamente la línea.
  const link = group(root, 0, 0, 0),
    path = group(link, 0, 0, 0),
    stop = group(link, 0, 0, 0);
  const from = vec(3.31, 3.105, -2.17),
    to = vec(2.38, 5.93, -1.74),
    middle = from.clone().lerp(to, 0.48);
  band(path, basic(0x53bbff, 0.54), from, to, 0.022);
  const packets = [0, 1, 2].map(() =>
    mesh(path, new T.SphereGeometry(0.068, 18, 12), basic(0x10caff), 0, 0, 0),
  );
  const hub = group(path, ...to.toArray());
  block(hub, silver, 0, 0, 0, 0.32, 0.22, 0.28, 0.028);
  for (const s of [-1, 1]) {
    block(hub, ink, 0.47 * s, 0, 0, 0.55, 0.038, 0.36);
    for (let j = 0; j < 4; j++)
      block(
        hub,
        satin(0x305392),
        s * (0.27 + 0.134 * j),
        0.019,
        0,
        0.123,
        0.019,
        0.349,
      );
  }
  hub.rotation.z = 0.18;
  hub.rotation.x = 1.04;
  band(stop, basic(0xff8942), from, middle, 0.026);
  block(stop, ink, middle.x, middle.y, middle.z, 1.7, 0.164, 1.26, 0.028);
  block(
    stop,
    basic(0xff7939),
    middle.x,
    middle.y + 0.086,
    middle.z,
    1.67,
    0.015,
    1.23,
  );
  for (let j = 0; j < 6; j++)
    block(
      stop,
      ink,
      middle.x - 0.7 + j * 0.275,
      middle.y + 0.103,
      middle.z,
      0.103,
      0.018,
      1.164,
    ).rotation.y = 0.135;
  const roof = group(root, 3.31, 2.613, -2.17);
  for (let j = 0; j < 4; j++)
    disc(
      roof,
      silver,
      j % 2 ? 0.289 : -0.289,
      0.014,
      j < 2 ? 0.145 : -0.145,
      0.024,
      0.028,
    );
  band(roof, ink, vec(0.068, 0.328, 0.013), vec(0.392, 0, 0.238), 0.014);
  // Pantalla de prueba sin acceso al equipo del visitante.
  const monitor = screen(root, 0.968, 0.509, 0.62, 1.29, -2.786);
  function display(mode) {
    const point = supportSteps[mode];
    monitor((ctx, w, h) => {
      if (!point) {
        ctx.fillStyle = "#081124";
        ctx.fillRect(0, 0, w, h);
        return;
      }
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#071334");
      bg.addColorStop(1, "#143c84");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#accdff";
      ctx.font = "600 22px Arial";
      ctx.fillText("ACSECURECCS     /     Soporte", 46, 58);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 44px Arial";
      ctx.fillText(point.status, 46, 149, w - 92);
      ctx.font = "30px Arial";
      ctx.fillText(point.subtitle, 46, 209, w - 92);
      const segment = (w - 92) / point.total;
      for (let i = 0; i < point.total; i++) {
        ctx.fillStyle =
          i > point.index
            ? "#364e71"
            : point.warn && i === point.index
              ? "#ffa557"
              : "#4ff0be";
        ctx.fillRect(46 + segment * i, 252, segment - 7, 17);
      }
      ctx.fillStyle = "#c8dbff";
      ctx.font = "22px Arial";
      ctx.fillText("Equipo de demostración", 46, h - 46);
      ctx.textAlign = "right";
      ctx.fillText(point.index + 1 + " / " + point.total, w - 46, h - 46);
    });
  }
  // Lector al pie del acceso para vehículos.
  const reader = group(root, -4.821, 1.036, 4.184);
  block(reader, ink, 0, 0, 0, 0.182, 0.276, 0.074, 0.019);
  block(reader, satin(0x242a35), 0, 0.002, 0.034, 0.16, 0.246, 0.019, 0.017);
  const light = basic(blue);
  block(reader, light, 0, 0.098, 0.045, 0.102, 0.007, 0.004, 0.002);
  for (let j = 0; j < 3; j++) {
    const wave = mesh(
      reader,
      new T.TorusGeometry(0.023 + 0.012 * j, 0.0024, 6, 26, 1.53),
      white,
      -0.019,
      0,
      0.049,
    );
    wave.rotation.z = -0.765;
  }
  block(reader, white, -0.014, -0.001, 0.047, 0.004, 0.01, 0.006, 0.002);
  for (let j = 0; j < 4; j++)
    block(
      reader,
      silver,
      -0.028 + j * 0.018,
      -0.087,
      0.045,
      0.011,
      0.003,
      0.002,
    );
  const card = group(reader, -0.114, -0.044, 0.11);
  card.rotation.z = -0.16;
  block(card, satin(0x213fa9), 0, 0, 0, 0.156, 0.097, 0.009, 0.004);
  block(card, white, -0.043, 0.02, 0.005, 0.042, 0.01, 0.002);
  block(card, light, 0.046, -0.022, 0.005, 0.037, 0.013, 0.002);
  // Detector pasivo, indicador de estado y zona de ejemplo.
  const sensor = group(root, 4.52, 1.77, 2.032);
  block(sensor, shell, 0, 0, 0, 0.244, 0.409, 0.145, 0.049);
  block(sensor, satin(0xcad4e0), 0, -0.051, 0.065, 0.207, 0.191, 0.056, 0.028);
  for (let j = 0; j < 13; j++)
    block(
      sensor,
      shell,
      0,
      -0.127 + j * 0.012,
      0.093,
      0.176,
      0.005,
      0.004,
      0.001,
    );
  block(sensor, rubber, 0, 0.109, 0.07, 0.119, 0.046, 0.009, 0.004);
  const detector = basic(0x8294ae);
  block(sensor, detector, 0, 0.109, 0.079, 0.071, 0.013, 0.009, 0.004);
  const motion = group(root, 0, 0, 0);
  const zone = fan(
    motion,
    [4.52, 1.72, 2.126],
    [
      [2.08, 0.058, 3.91],
      [4.58, 0.058, 3.91],
      [4.54, 0.038, 2.91],
      [3.885, 0.038, 2.91],
    ],
    0x00b98a,
  );
  const warn = new T.PointLight(0xff2105, 0, 2.8);
  warn.position.set(4.28, 1.65, 2.47);
  root.add(warn);
  const target = group(root, 3.72, 0.067, 3.62);
  for (const r of [0.14, 0.24, 0.33]) {
    const ring = mesh(
      target,
      new T.RingGeometry(r - 0.033, r, 44),
      basic(red),
      0,
      0,
      0,
    );
    ring.rotation.x = -Math.PI / 2;
  }
  const security = securityDevices(root);
  const parts = { group, block, mesh, disc, basic, satin, screen };
  const smart = connectedHome(root, parts);
  const pc = assemblePC(root, parts);
  let which = -1,
    step = 0,
    changed = 0;
  function set(i, mode) {
    which = i;
    step = mode;
    changed = performance.now();
    const enabled = (j) => which === j && step > 0;
    security.set(i, mode);
    smart.set(i === 8 ? mode : 0);
    pc.set(i === 9 ? mode : -1);
    gateView.visible = enabled(0) && mode === 2;
    signals[0].visible = enabled(1);
    signals[1].visible = second.visible = enabled(1) && mode === 2;
    link.visible = enabled(2);
    path.visible = mode === 1;
    stop.visible = mode === 2;
    display(i === 3 ? mode : i === 9 ? -1 : 0);
    card.visible = enabled(4);
    light.color.setHex(!card.visible ? blue : mode === 1 ? mint : red);
    motion.visible = enabled(5);
    target.visible = motion.visible && mode === 2;
    detector.color.setHex(!motion.visible ? 0x8294ae : mode === 1 ? mint : red);
    zone.material.color.setHex(mode === 1 ? 0x03e2a1 : red);
    motion.children[1].material.color.copy(zone.material.color);
    warn.intensity = 0;
  }
  function tick(now, k, reduce) {
    const elapsed = Math.max(0, now - changed),
      phase = reduce ? 0.18 : elapsed / 1800;
    const scanning = security.animate(phase);
    const smartMoving = smart.animate(elapsed, k, reduce);
    const pcMoving = pc.animate(elapsed, reduce);
    const heading = gateView.visible ? -1.26 : 0;
    joint.rotation.y += (heading - joint.rotation.y) * k;
    if (signals[0].visible) {
      for (const network of signals)
        network.children.forEach((obj, j) => {
          if (j < 2) return;
          const progress = (phase + j * 0.25) % 1;
          obj.scale.setScalar(0.2 + progress * 3.42);
          obj.material.opacity = 1 - progress * 0.52;
        });
    }
    if (link.visible && path.visible)
      packets.forEach((p, j) =>
        p.position.copy(from).lerp(to, (phase + j / 3) % 1),
      );
    if (target.visible) {
      const pulse = reduce ? 0.75 : 0.56 + 0.44 * Math.sin(elapsed * 0.005);
      warn.intensity = pulse * 1.86;
      zone.material.opacity = 0.139 + 0.19 * pulse;
    } else zone.material.opacity = 0.145;
    return (
      smartMoving ||
      pcMoving ||
      Math.abs(heading - joint.rotation.y) > 0.001 ||
      (!reduce &&
        (scanning ||
          signals[0].visible ||
          (link.visible && path.visible) ||
          target.visible))
    );
  }
  set(-1, 0);
  return { set, tick };
}

// Identidades sintéticas dibujadas con geometría local. No se leen sensores del visitante.
function securityDevices(root) {
  const ink = satin(0x141f2d, 0.28),
    steel = satin(0x788694),
    metal = satin(0xc3cbd3);
  const scanner = group(root, 1.24, 1.27, 2.003);
  block(scanner, steel, 0, 0, 0, 0.194, 0.319, 0.08, 0.02);
  block(scanner, ink, 0, 0, 0.03, 0.186, 0.31, 0.052, 0.018);
  const bio = basic(blue);
  block(scanner, bio, 0, 0.123, 0.058, 0.088, 0.005, 0.004, 0.002);
  disc(scanner, steel, 0, -0.093, 0.057, 0.039, 0.012, true);
  disc(scanner, bio, 0, -0.093, 0.064, 0.032, 0.004, true);
  disc(scanner, ink, 0, -0.093, 0.067, 0.027, 0.005, true);
  const paint = screen(scanner, 0.154, 0.133, 0, 0.032, 0.058, 352);
  function fingerprint(step) {
    const accent = ["#72caff", "#53ffcd", "#ff8267"][step];
    paint((c, w, h) => {
      c.fillStyle = "#091221";
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h * 0.41);
      c.strokeStyle = accent;
      c.lineWidth = 7;
      c.lineCap = "round";
      for (let j = 0; j < 7; j++) {
        const radius = 13 + j * 12;
        c.beginPath();
        c.ellipse(0, 0, radius, radius * 1.08, 0, -Math.PI - 0.37, -0.16);
        c.stroke();
        c.beginPath();
        c.moveTo(radius, 3);
        c.bezierCurveTo(
          radius + 4,
          34,
          radius + 3,
          58,
          radius + 20 - j * 2,
          73 - j * 5,
        );
        c.stroke();
        c.beginPath();
        c.moveTo(-radius, 4);
        c.quadraticCurveTo(-radius, 35, -radius - 19, 60 - j * 6);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(1, 41, -11, 79);
      c.stroke();
      c.font = "bold 28px Arial";
      c.textAlign = "center";
      c.fillStyle = accent;
      c.fillText(["HUELLA", "PERMITIDO", "DENEGADO"][step], 0, 140);
    });
  }
  // Cuatro líneas con soportes y aisladores. El estado luminoso ilustra el diagnóstico.
  const fence = group(root, 3.48, 0.744, 4.025),
    panel = basic(mint);
  const alertLine = basic(red),
    stripe = basic(blue, 0.9);
  for (const x of [-1.73, -0.58, 0.58, 1.73]) {
    block(fence, steel, x, 0.394, 0, 0.044, 0.796, 0.052, 0.004);
    block(fence, ink, x, 0.801, 0, 0.054, 0.033, 0.06, 0.004);
    block(fence, steel, x, 0.018, 0, 0.135, 0.036, 0.123, 0.008);
    for (let j = 0; j < 4; j++) {
      const y = 0.164 + j * 0.187;
      disc(fence, ink, x, y, 0.056, 0.027, 0.094, true);
      disc(fence, ink, x, y, 0.079, 0.04, 0.028, true);
    }
  }
  for (let j = 0; j < 4; j++)
    band(
      fence,
      metal,
      vec(-1.735, 0.164 + j * 0.187, 0.099),
      vec(1.735, 0.164 + j * 0.187, 0.099),
      0.007,
    );
  const diagnosis = group(fence, 0, 0, 0);
  for (const j of [0, 1, 2, 3])
    block(
      diagnosis,
      alertLine,
      0,
      0.164 + j * 0.187,
      0.11,
      1.13,
      0.016,
      0.012,
      0.005,
    );
  const pulses = group(fence, 0, 0, 0);
  for (let j = 0; j < 4; j++)
    block(
      pulses,
      stripe,
      0,
      0.164 + j * 0.187,
      0.109,
      0.28,
      0.017,
      0.015,
      0.006,
    );
  block(fence, ink, -1.24, 0.45, 0.122, 0.513, 0.317, 0.038, 0.015);
  const sign = screen(fence, 0.487, 0.292, -1.24, 0.45, 0.143, 384);
  sign((c, w, h) => {
    c.fillStyle = "#ffcd2a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#14161d";
    c.beginPath();
    c.moveTo(191, 14);
    c.lineTo(138, 85);
    c.lineTo(181, 85);
    c.lineTo(159, 147);
    c.lineTo(246, 57);
    c.lineTo(202, 57);
    c.lineTo(233, 14);
    c.fill();
    c.font = "bold 28px Arial";
    c.textAlign = "center";
    c.fillText("CERCA ELÉCTRICA", w / 2, h - 30);
  });
  block(fence, ink, 1.13, 0.383, 0.113, 0.353, 0.46, 0.129, 0.019);
  block(fence, steel, 1.13, 0.368, 0.172, 0.312, 0.389, 0.046, 0.011);
  block(fence, ink, 1.13, 0.435, 0.195, 0.263, 0.148, 0.009, 0.009);
  block(fence, panel, 1.13, 0.435, 0.202, 0.201, 0.046, 0.012, 0.005);
  for (let j = 0; j < 3; j++)
    block(fence, ink, 1.13, 0.241 + 0.023 * j, 0.196, 0.196, 0.009, 0.008);
  function set(i, step) {
    const state = i === 6 ? step : 0;
    fingerprint(state);
    bio.color.setHex([blue, mint, red][state]);
    diagnosis.visible = i === 7 && step === 1;
    pulses.visible = i === 7 && step !== 1;
    stripe.color.setHex(step === 2 ? mint : 0x41dafa);
    panel.color.setHex(diagnosis.visible ? red : mint);
  }
  function animate(phase) {
    if (pulses.visible) pulses.position.x = ((phase % 1) - 0.5) * 3.18;
    return pulses.visible;
  }
  return { set, animate };
}
