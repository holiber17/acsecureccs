import * as T from "three";

// Medidas ilustrativas en metros. El origen de la casa es el centro del terreno,
// +Y es vertical y +Z apunta a la calle. La consola mira hacia el interior.
export function connectedHome(
  root,
  { group, block, mesh, disc, basic, satin, screen },
) {
  const console = group(root, -1.55, 0, 1.42);
  console.rotation.y = Math.PI;
  const walnut = satin(0x9b5d39),
    oak = satin(0xdd965c),
    ink = satin(0x18202d),
    black = satin(0x060910),
    brass = satin(0xcd9753, 0.28),
    cloth = satin(0x485369);
  const cyan = basic(0x54dfff),
    glow = basic(0x314257);
  block(console, walnut, 0, 0.64, 0, 1.57, 0.38, 0.385, 0.018);
  for (const s of [-1, 1]) {
    block(console, oak, 0.391 * s, 0.645, 0.191, 0.768, 0.34, 0.019, 0.008);
    block(console, brass, 0.39 * s, 0.728, 0.211, 0.154, 0.012, 0.019);
    for (const z of [-0.125, 0.125])
      block(console, ink, 0.68 * s, 0.3, z, 0.048, 0.33, 0.052);
  }
  block(console, oak, 0, 0.843, 0, 1.62, 0.042, 0.41, 0.012);

  // El paño enrollable se despliega desde el eje superior con la barra en su borde.
  block(console, ink, 0, 1.962, -0.23, 1.62, 0.086, 0.091, 0.017);
  const shade = group(console, 0, 1.925, -0.23);
  block(shade, satin(0xd7cab9), 0, -0.5, 0, 1.57, 1, 0.013);
  const seam = satin(0xb5a798);
  for (let i = 1; i < 18; i++)
    block(shade, seam, 0, -i / 18, 0.007, 1.562, 0.011, 0.003);
  const rail = block(console, ink, 0, 0, -0.23, 1.582, 0.026, 0.028, 0.006);

  // Dos cajas acústicas con conos y un altavoz de control con aro luminoso.
  const waves = [];
  for (const side of [-1, 1]) {
    const cabinet = group(console, 0.655 * side, 0.868, 0.008);
    cabinet.rotation.y = -side * 0.14;
    block(cabinet, ink, 0, 0.163, 0, 0.208, 0.326, 0.214, 0.018);
    for (const [y, r] of [
      [0.108, 0.078],
      [0.245, 0.037],
    ]) {
      disc(cabinet, black, 0, y, 0.11, r, 0.015, true);
      disc(cabinet, cloth, 0, y, 0.117, r * 0.8, 0.009, true);
      disc(cabinet, black, 0, y, 0.125, r * 0.39, 0.014, true);
    }
    for (let i = 0; i < 3; i++)
      waves.push(
        mesh(
          cabinet,
          new T.RingGeometry(0.094, 0.099, 48),
          basic(0x69ddff, 0.55),
          0,
          0.108,
          0.145,
        ),
      );
  }
  const hub = group(console, 0.02, 0.865, 0.058);
  disc(hub, ink, 0, 0.052, 0, 0.108, 0.103);
  disc(hub, glow, 0, 0.101, 0, 0.1085, 0.008);
  disc(hub, cloth, 0, 0.106, 0, 0.103, 0.006);
  for (let i = -1; i <= 1; i++)
    disc(hub, cyan, i * 0.024, 0.055, 0.106, 0.005, 0.004, true);
  const lamp = group(console, -0.327, 0.865, 0);
  disc(lamp, brass, 0, 0.014, 0, 0.106, 0.028);
  disc(lamp, brass, 0, 0.158, 0, 0.013, 0.29);
  const linen = satin(0xe7dac7);
  mesh(
    lamp,
    new T.CylinderGeometry(0.116, 0.163, 0.205, 42),
    linen,
    0,
    0.356,
    0,
  );
  const light = new T.PointLight(0xffad50, 0, 1.55);
  lamp.add(light);
  light.position.set(0, 0.265, 0.055);
  const tablet = group(console, 0.338, 0.979, 0.058);
  tablet.rotation.x = -0.23;
  block(tablet, black, 0, 0, 0, 0.307, 0.206, 0.029, 0.017);
  const display = screen(tablet, 0.285, 0.18, 0, 0, 0.016, 384);
  let mode = 0;
  function set(next) {
    mode = next;
    glow.color.setHex(mode === 4 ? 0x55ffae : 0x4ac9fd);
    for (const wave of waves) wave.visible = mode === 3;
    display((ctx, w, h) => {
      ctx.fillStyle = "#071833";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = mode === 4 ? "#49ffb0" : "#66daff";
      ctx.font = "bold 50px Arial";
      ctx.textAlign = "center";
      ctx.fillText(
        ["En casa", "Luz", "Privacidad", "Audio", "Seguridad"][mode],
        w / 2,
        98,
      );
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 34px Arial";
      ctx.fillText(
        ["En espera", "Encendida", "Activada", "Envolvente", "Activa"][mode],
        w / 2,
        166,
      );
    });
  }
  function animate(elapsed, k, reduce) {
    const length = mode >= 2 ? 1.032 : 0.096;
    const energy = mode > 0 && mode < 4 ? 0.88 : 0;
    const factor = reduce ? 1 : 1 - Math.pow(1 - k, 0.39);
    shade.scale.y += (length - shade.scale.y) * factor;
    rail.position.y = shade.position.y - shade.scale.y;
    light.intensity += (energy - light.intensity) * factor;
    linen.emissive.setHex(0xffad4b).multiplyScalar(light.intensity * 1.7);
    if (mode === 3)
      waves.forEach((wave, i) => {
        const progress = (elapsed / 1480 + i / 3) % 1;
        wave.scale.setScalar(0.5 + progress * 1.28);
        wave.position.z = 0.14 + progress * 0.175;
        wave.material.opacity = 0.84 * (1 - progress);
      });
    return (
      !reduce &&
      (mode === 3 ||
        Math.abs(length - shade.scale.y) + Math.abs(energy - light.intensity) >
          0.001)
    );
  }
  shade.scale.y = 0.096;
  return { set, animate };
}

// Chasis de ejemplo sobre la mesa. El lateral abierto mira hacia -X.
export function assemblePC(root, { group, block, mesh, disc, basic, satin }) {
  const tower = group(root, 1.35, 0.861, -2.54);
  const ink = satin(0x151a25),
    steel = satin(0x3c4656, 0.35),
    pcb = satin(0x122334),
    silver = satin(0x939ead, 0.37),
    black = satin(0x070b13);
  const board = group(tower, 0, 0, 0),
    graphics = group(tower, 0, 0, 0);
  const leds = [basic(0x1e2934), basic(0x345981), basic(0x182637)];
  for (const s of [-1, 1]) {
    block(tower, ink, 0, 0.01, 0.16 * s, 0.214, 0.02, 0.035, 0.007);
    block(tower, ink, 0, s > 0 ? 0.507 : 0.031, 0, 0.245, 0.029, 0.477, 0.007);
    for (const x of [-0.112, 0.112])
      block(tower, ink, x, 0.27, s * 0.224, 0.021, 0.46, 0.025);
  }
  block(tower, steel, 0.112, 0.268, 0, 0.018, 0.467, 0.443);
  block(tower, ink, 0, 0.265, -0.229, 0.234, 0.463, 0.015);
  block(tower, ink, 0, 0.269, 0.222, 0.231, 0.45, 0.028);
  block(tower, steel, 0, 0.091, 0, 0.232, 0.093, 0.441, 0.006);
  for (let i = 0; i < 13; i++)
    block(tower, black, -0.117, 0.088, -0.18 + i * 0.012, 0.003, 0.046, 0.007);
  for (let i = 0; i < 12; i++)
    block(tower, black, 0, 0.522, 0.012 * i - 0.19, 0.154, 0.002, 0.006);
  disc(tower, leds[0], -0.078, 0.522, 0.188, 0.011, 0.003);
  const rotors = [];
  function fan(parent, x, y, z, r, side, led) {
    const axle = group(parent, x, y, z);
    if (side) axle.rotation.y = -Math.PI / 2;
    disc(axle, black, 0, 0, 0, r, 0.009, true);
    const ring = mesh(
      axle,
      new T.TorusGeometry(r * 0.925, 0.003, 8, 48),
      led,
      0,
      0,
      0.008,
    );
    const rotor = group(axle, 0, 0, 0.008);
    rotors.push(rotor);
    for (let i = 0; i < 7; i++) {
      const a = (2 * Math.PI * i) / 7;
      block(
        rotor,
        steel,
        Math.cos(a) * 0.45 * r,
        Math.sin(a) * 0.45 * r,
        0,
        r * 0.67,
        r * 0.245,
        0.004,
        0.004,
      ).rotation.z = a + 0.35;
    }
    disc(axle, silver, 0, 0, 0.014, r * 0.235, 0.006, true);
    return ring;
  }
  for (let i = 0; i < 3; i++)
    fan(tower, 0, 0.118 + i * 0.15, 0.236, 0.071, false, leds[i]);
  block(board, pcb, 0.094, 0.315, -0.022, 0.013, 0.332, 0.348, 0.007);
  for (let j = 0; j < 6; j++) {
    block(board, silver, 0.078, 0.42 - j * 0.028, -0.18, 0.022, 0.018, 0.019);
    block(board, steel, 0.079, 0.244 - j * 0.016, -0.044, 0.024, 0.007, 0.226);
  }
  block(board, steel, 0.066, 0.36, -0.07, 0.064, 0.149, 0.145, 0.01);
  fan(board, 0.028, 0.36, -0.07, 0.068, true, leds[1]);
  for (let i = 0; i < 2; i++) {
    block(
      board,
      ink,
      0.054,
      0.363,
      0.045 + i * 0.031,
      0.064,
      0.158,
      0.019,
      0.004,
    );
    block(board, leds[i], 0.021, 0.363, 0.045 + i * 0.031, 0.003, 0.149, 0.011);
  }
  block(board, steel, 0.082, 0.257, 0.08, 0.012, 0.022, 0.104);
  block(graphics, black, 0.006, 0.207, -0.04, 0.183, 0.068, 0.349, 0.009);
  block(graphics, leds[2], -0.086, 0.22, -0.04, 0.004, 0.005, 0.339);
  for (let i = 0; i < 23; i++)
    block(
      graphics,
      steel,
      -0.086,
      0.192,
      -0.19 + 0.013 * i,
      0.003,
      0.019,
      0.006,
    );
  const glass = block(
    tower,
    basic(0x5c96ac, 0.15),
    -0.122,
    0.27,
    0,
    0.004,
    0.449,
    0.45,
  );
  let step = -1;
  function set(mode) {
    step = mode;
    board.visible = mode !== 0;
    graphics.visible = mode !== 0 && mode !== 1;
    const on = mode === 3 || mode < 0;
    glass.visible = on;
    leds.forEach((mat, i) =>
      mat.color.setHex(on ? [0x44eaff, 0x5479ff, 0xbe67ff][i] : 0x37485d),
    );
  }
  function animate(elapsed, reduce) {
    const insert = reduce ? 0 : Math.max(0, 1 - elapsed / 600) ** 3;
    board.position.x = step === 1 ? -0.215 * insert : 0;
    graphics.position.x = step === 2 ? -0.175 * insert : 0;
    glass.position.x = -0.122 - (step === 3 ? 0.082 * insert : 0);
    const running = step === 3 && !reduce && elapsed < 2300;
    if (running)
      rotors.forEach((rotor) => (rotor.rotation.z = -elapsed * 0.009));
    return running || (step > 0 && insert > 0);
  }
  return { set, animate };
}
