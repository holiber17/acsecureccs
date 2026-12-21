import * as T from "three";
import { materials } from "./surfaces.js";
import { RoundedBoxGeometry } from "./lib/rounded.js";
import { mergeGeometries } from "./lib/merge.js";

// Maqueta ilustrativa, medidas aproximadas en metros. Y vertical, calle en +Z.
// El origen está en el centro del terreno a nivel del pavimento.
const tau = Math.PI * 2,
  stone = 0xebe5da,
  oak = 0xa9693f,
  white = 0xfffaf0,
  ink = 0x242635,
  glass = 0x37516a;
export function architecture(space) {
  const group = new T.Group(),
    fixed = new T.Group();
  group.add(fixed);
  let seed = 17;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { surface, block } = materials();
  const categories = [
    [
      oak,
      0x896143,
      0xc18a59,
      0xbb8054,
      0xd6a26c,
      0xcb986a,
      0xad7247,
      0xa56b40,
      0xd69b5d,
      0xb8865c,
      0xb07d54,
      0xe1b282,
      0xa36a47,
      0x95603b,
    ],
    [0x72523c, 0xae7246],
    [
      stone,
      white,
      0xe1dcd2,
      0xdbd6cd,
      0xe5dccc,
      0xd9cdbb,
      0xded5c7,
      0xccc1ae,
      0xd7c9b5,
    ],
    [0xb2aaa3, 0x8f877d, 0xae9b82, 0x947c64, 0xa59482],
    [0xf5dfbe, 0xb25d30, 0x657869, 0x9c8c73, 0x244d6f],
    [],
    [0x18488c, 0x858890, 0x15528f, 0xbabfc7],
    [glass, 0x192535, 0x285ab5, 0x4f8fb7],
  ];
  const types = new Map(
    categories.flatMap((colors, i) => colors.map((color) => [color, i + 1])),
  );
  const light = new T.MeshBasicMaterial({ color: 0xffd287 });
  const geom = [];
  function solid(shape, c, x, y, z, rx = 0, ry = 0, rz = 0, parent = fixed) {
    const obj = new T.Mesh(shape, typeof c === "number" ? surface : c);
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    if (c === light) {
      group.add(obj);
      return obj;
    }
    const finish =
      shape.type === "BufferGeometry" && !types.has(c)
        ? 6
        : (types.get(c) ?? 0);
    shape.setAttribute(
      "finish",
      new T.BufferAttribute(
        new Float32Array(shape.attributes.position.count).fill(finish),
        1,
      ),
    );
    if (typeof c === "number") {
      const tint = new T.Color(c),
        rgb = new Float32Array(shape.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
      if (finish === 6)
        for (let i = 0; i < rgb.length; i += 3) {
          const f =
            0.52 +
            Math.min(1, Math.max(0, shape.attributes.position.getY(i / 3))) *
              0.53;
          rgb[i] *= f;
          rgb[i + 1] *= f;
          rgb[i + 2] *= f;
        }
      shape.setAttribute("color", new T.BufferAttribute(rgb, 3));
    }
    if (parent !== fixed) {
      obj.castShadow = obj.receiveShadow = true;
      parent.add(obj);
      return obj;
    }
    obj.updateMatrix();
    shape.applyMatrix4(obj.matrix);
    geom.push(shape.index ? shape.toNonIndexed() : shape);
    return obj;
  }
  function box(
    x,
    y,
    z,
    w,
    h,
    d,
    c,
    r = 0,
    ry = 0,
    parent = fixed,
    rx = 0,
    rz = 0,
  ) {
    if (
      parent === fixed &&
      c !== light &&
      w * h * d > 0.003 &&
      !rx &&
      !rz &&
      !ry
    )
      block(x, y, z, w, h, d);
    if (c === oak && h > w * 2 && h > d) c = 0xae7246;
    return solid(
      r
        ? new RoundedBoxGeometry(w, h, d, r > 0.047 ? 3 : 1, r)
        : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      parent,
    );
  }
  function cyl(x, y, z, r, h, c, top = r, rx = 0, rz = 0, parent = fixed) {
    if (!rx && !rz && r * h > 0.025) block(x, y, z, r * 1.56, h, r * 1.56);
    return solid(
      new T.CylinderGeometry(top, r, h, 20),
      c,
      x,
      y,
      z,
      rx,
      0,
      rz,
      parent,
    );
  }
  function led(x, y, z, w, h, d) {
    return box(x, y, z, w, h, d, light);
  }
  const leaf = (x, y, z, angle, length, bend, width, c) => {
    const pos = [],
      uv = [];
    for (let i = 0; i < 6; i++) {
      const f = i / 5,
        l = length * f,
        w = width * Math.sin(Math.PI * f) ** 0.55;
      const py = y + f * length * (1.1 - bend * f);
      const a = x + l * Math.cos(angle),
        b = z + l * Math.sin(angle);
      for (let side = -1; side <= 1; side++) {
        pos.push(
          a + side * w * Math.sin(angle),
          py - Math.abs(side) * w * 0.55,
          b - side * w * Math.cos(angle),
        );
        uv.push(side * 0.5 + 0.5, f);
      }
    }
    const geometry = new T.BufferGeometry(),
      index = [];
    for (let i = 0; i < 15; i += 3)
      for (let j = i; j < i + 2; j++)
        index.push(j, j + 1, j + 3, j + 1, j + 4, j + 3);
    geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    solid(geometry, c, 0, 0, 0);
  };
  // Curva de la nervadura y foliolos individuales, alternados a ambos lados.
  function frond(x, y, z, az, len, drop, col) {
    const a = Math.cos(az),
      b = Math.sin(az);
    const pt = (f, lateral, down) => [
      x + a * len * f - b * lateral,
      y + len * f * (1.14 - drop * f) - down,
      z + b * len * f + a * lateral,
    ];
    const pos = [],
      uv = [],
      indices = [];
    function blade(p, q, r) {
      const i = pos.length / 3;
      pos.push(...p, ...q, ...r);
      uv.push(0, 0, 1, 0, 0.5, 1);
      indices.push(i, i + 1, i + 2);
    }
    for (let j = 0; j < 24; j++) {
      const k = j / 24;
      for (const side of [-1, 1]) {
        const reach =
          (0.182 + 0.048 * rng()) *
          len *
          Math.sin((0.04 + 0.94 * k) * Math.PI) ** 0.65;
        const base = pt(k, 0, 0),
          joint = pt(k + 0.065, side * reach * 0.54, 0.04 * len);
        const tip = pt(k + 0.135, side * reach, (0.066 + rng() * 0.084) * len);
        const edge = pt(k + 0.045, 0, 0);
        blade(base, edge, joint);
        blade(joint, edge, tip);
        blade(pt(k, -0.01, 0), pt(k, 0.01, 0), pt(k + 0.05, 0, 0));
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    solid(geo, col, 0, 0, 0);
  }
  function garden(x, z, y, size = 1, palm = false) {
    const colors = [
      0x264924, 0x889638, 0x548037, 0x496720, 0x204629, 0x637b34, 0x92a251,
    ];
    if (palm) {
      const trunk = size * 1.92;
      cyl(x, y + trunk * 0.5, z, 0.107, trunk, 0x72523c, 0.064);
      for (let k = 0; k < 18; k++)
        cyl(
          x,
          y + trunk * (0.025 + k / 18),
          z,
          0.115 - k * 0.0027,
          0.023,
          0x564934,
          0.11 - k * 0.0027,
        );
      y += trunk;
      for (let i = 0; i < 16; i++) {
        const m = i / 16;
        frond(
          x,
          y,
          z,
          i * 2.4,
          size * (0.61 + 0.67 * m + 0.17 * rng()),
          0.32 + m * 1.55,
          colors[(i * 3) % 7],
        );
      }
      return;
    }
    block(x, y + 0.16 * size, z, 0.45 * size, 0.35 * size, 0.45 * size, 98);
    const large = size > 0.6;
    for (let i = 0; i < (large ? 24 : 14); i++) {
      const length = size * (0.22 + 0.43 * rng());
      const len =
        x === 5 && z > 0.55
          ? Math.min(length, 0.34)
          : x > 2 && z > 1.45
            ? Math.min(length * 0.68, 3.82 - z, 0.46)
            : length;
      leaf(
        x,
        y,
        z,
        i * 2.4,
        len,
        0.08 + rng() * 1.39,
        len * (0.064 + 0.126 * rng()),
        colors[Math.floor(rng() * 7)],
      );
    }
  }
  function pot(x, y, z, s = 0.8) {
    cyl(x, y + s * 0.19, z, s * 0.21, s * 0.38, 0xc19d7a, s * 0.27);
    cyl(x, y + s * 0.38, z, s * 0.25, 0.02, 0x544135);
    garden(x, z, y + 0.38 * s, s * 0.92);
  }
  function desk(x, z, base = 0) {
    for (const i of [-0.78, 0.78]) box(x + i, 0.4, z, 0.075, 0.8, 0.79, ink);
    box(x, 0.81, z, 1.86, 0.09, 0.87, oak, 0.03);
    box(x, 0.88, z - 0.18, 0.41, 0.04, 0.24, ink);
    box(x, 1.01, z - 0.18, 0.07, 0.27, 0.06, ink);
    box(x, 1.29, z - 0.18, 1.02, 0.57, 0.06, ink, 0.02);
    box(x, 1.29, z - 0.145, 0.96, 0.51, 0.015, base ? 0x4f8fb7 : 0x285ab5);
    box(x, 0.879, z + 0.15, 0.6, 0.036, 0.19, 0xaab0ba, 0.01);
    for (let row = 0; row < 4; row++) {
      for (let key = 0; key < 13; key++)
        box(
          x - 0.267 + key * 0.0445,
          0.899,
          z + 0.086 + row * 0.043,
          0.037,
          0.008,
          0.035,
          ink,
        );
    }
    box(x, 0.878, z + 0.024, 1.22, 0.015, 0.6, 0x262931, 0.006);
    box(x, 1.572, z - 0.224, 0.137, 0.054, 0.064, ink, 0.019);
    box(x, 1.297, z - 0.135, 0.72, 0.27, 0.008, 0x174085);
    for (let row = 0; row < 4; row++)
      box(
        x - 0.244 + row * 0.021,
        1.381 - row * 0.06,
        z - 0.127,
        0.116 + row * 0.052,
        0.023,
        0.004,
        0x91addc,
      );
    box(x, 1.96, z - 0.487, 1.75, 0.062, 0.244, oak);
    led(x, 1.921, z - 0.409, 1.66, 0.017, 0.022);
    for (let j = 0; j < 7; j++) {
      const h = 0.18 + 0.055 * (j % 3);
      box(
        x - 0.77 + j * 0.06,
        1.991 + h * 0.5,
        z - 0.49,
        0.054,
        h,
        0.146,
        [ink, 0xab523e, 0xf4e5db, 0x7f623b][j % 4],
      );
    }
    pot(x + 0.64, 1.99, z - 0.5, 0.48);
    box(x + 0.43, 0.88, z + 0.17, 0.095, 0.05, 0.14, ink, 0.02);
    pot(x - 0.71, 0.86, z - 0.17, 0.45);
    cyl(x, 0.23, z + 0.91, 0.044, 0.4, ink);
    cyl(x, 0.04, z + 0.91, 0.3, 0.05, ink);
    box(x, 0.47, z + 0.91, 0.6, 0.12, 0.59, ink, 0.055);
    for (const s of [-1, 1]) {
      box(x + s * 0.307, 0.59, z + 0.961, 0.042, 0.22, 0.044, ink);
      box(x + s * 0.308, 0.709, z + 0.938, 0.057, 0.046, 0.426, ink, 0.021);
    }
    box(x, 0.8, z + 1.19, 0.58, 0.62, 0.11, ink, 0.055);
  }
  function sofa(x, z, w, c) {
    box(x, 0.23, z, w, 0.32, 0.95, c, 0.11);
    box(x, 0.57, z - 0.43, w, 0.68, 0.23, c, 0.11);
    for (let i = -1; i <= 1; i++) {
      box(
        x + (i * (w - 0.34)) / 3,
        0.46,
        z + 0.05,
        (w - 0.4) / 3,
        0.2,
        0.73,
        c,
        0.078,
      );
      box(
        x + (i * (w - 0.34)) / 3,
        0.71,
        z - 0.24,
        (w - 0.42) / 3,
        0.51,
        0.22,
        c,
        0.094,
        0,
        fixed,
        -0.16,
      );
    }
    for (const s of [-1, 1]) {
      box(x + s * (w / 2 - 0.1), 0.45, z, 0.23, 0.62, 1, c, 0.07);
      box(
        x + s * (w / 2 - 0.4),
        0.76,
        z + 0.05,
        0.35,
        0.38,
        0.14,
        s === 1 ? 0xb25d30 : 0x657869,
        0.045,
        0.25 * s,
        fixed,
        -0.23,
        0.22 * s,
      );
    }
  }
  function shelves(x, z, w) {
    box(x, 1, z, w, 1.95, 0.05, 0x896143);
    for (let i = 0; i < 5; i++)
      box(x, 0.1 + i * 0.47, z + 0.18, w, 0.055, 0.38, oak);
    for (const s of [-1, 1])
      box(x + s * w * 0.5, 1, z + 0.18, 0.05, 1.93, 0.38, oak);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 7; j++) {
        const h = 0.19 + rng() * 0.22;
        box(
          x - w * 0.44 + j * 0.128,
          0.13 + i * 0.47 + h / 2,
          z + 0.2,
          0.105,
          h,
          0.23,
          [ink, 0xc87547, 0x9c9685, 0xf6f2dd, 0x315866][(j + i) % 5],
        );
      }
    pot(x + w * 0.29, 1.56, z + 0.21, 0.54);
  }
  function car(x, z) {
    const blue = 0x15528f,
      chrome = 0xbabfc7;
    // Carrocería y parabrisas definidos por secciones transversales.
    function body(sections, c, lower) {
      const coords = [],
        idx = [];
      const profile = [
        [-1, 0.04],
        [-1, 0.59],
        [-0.985, 0.83],
        [-0.93, 0.953],
        [-0.815, 0.985],
        [-0.48, 0.997],
        [0, 1],
        [0.48, 0.997],
        [0.815, 0.985],
        [0.93, 0.953],
        [0.985, 0.83],
        [1, 0.59],
        [1, 0.04],
      ];
      sections.forEach(([d, half, top, lo], j) => {
        profile.forEach(([u, v], k) => {
          const r = coords.length / 3,
            n = profile.length;
          coords.push(
            x + u * (half + (1 - v) * (lo || 0)),
            lower + (top - lower) * v,
            z + d,
          );
          if (j && k) idx.push(r - n - 1, r - 1, r, r - n - 1, r, r - n);
        });
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
      g.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          new Float32Array((coords.length / 3) * 2),
          2,
        ),
      );
      g.setIndex(idx);
      g.computeVertexNormals();
      solid(g, c, 0, 0, 0);
    }
    body(
      [
        [-1.747, 0.59, 0.61],
        [-1.72, 0.73, 0.78],
        [-1.61, 0.8, 0.83],
        [-1.26, 0.839, 0.858],
        [-0.69, 0.85, 0.83],
        [0.36, 0.844, 0.822],
        [0.94, 0.857, 0.799],
        [1.42, 0.824, 0.753],
        [1.643, 0.764, 0.661],
        [1.718, 0.648, 0.5],
        [1.741, 0.584, 0.247],
      ],
      blue,
      0.198,
    );
    box(x, 0.487, z - 1.697, 1.35, 0.49, 0.063, blue, 0.03);
    body(
      [
        [-1.52, 0.707, 0.815],
        [-1.42, 0.727, 0.975, 0.04],
        [-1.135, 0.679, 1.235, 0.115],
        [-0.93, 0.643, 1.317, 0.138],
        [-0.38, 0.636, 1.355, 0.14],
        [0.045, 0.629, 1.333, 0.144],
        [0.18, 0.654, 1.292, 0.12],
        [0.785, 0.738, 0.892, 0.046],
        [0.936, 0.754, 0.765],
      ],
      0x192535,
      0.734,
    );
    body(
      [
        [-1.177, 0.604, 1.278],
        [-1.025, 0.636, 1.327],
        [-0.73, 0.64, 1.362],
        [-0.4, 0.641, 1.375],
        [-0.139, 0.641, 1.37],
        [0.02, 0.636, 1.356],
        [0.102, 0.623, 1.329],
      ],
      blue,
      1.256,
    );
    box(x, 1.377, z - 0.433, 0.96, 0.014, 0.633, glass, 0.007);
    for (const s of [-1, 1]) {
      const pos = x + s * 0.76;
      for (const end of [-1, 1]) {
        const v = z + end * 1.111;
        cyl(
          x + s * 0.79,
          0.326,
          v,
          0.32,
          0.169,
          0x151a21,
          0.32,
          0,
          Math.PI / 2,
        );
        cyl(
          x + s * 0.884,
          0.326,
          v,
          0.201,
          0.014,
          0x242833,
          0.201,
          0,
          Math.PI / 2,
        );
        cyl(x + s * 0.89, 0.326, v, 0.073, 0.02, chrome, 0.073, 0, Math.PI / 2);
        for (let k = 0; k < 5; k++)
          box(
            x + s * 0.896,
            0.326,
            v,
            0.016,
            0.035,
            0.38,
            chrome,
            0,
            0,
            fixed,
            (k * Math.PI) / 5,
          );
      }
      box(
        x + s * 0.721,
        1.027,
        z - 0.531,
        0.057,
        0.576,
        0.105,
        ink,
        0,
        0,
        fixed,
        0,
        0.259 * s,
      );
      box(
        x + s * 0.728,
        1.014,
        z + 0.455,
        0.057,
        0.069,
        0.801,
        blue,
        0,
        0,
        fixed,
        0.65,
      );
      box(
        x + s * 0.732,
        1.013,
        z - 1.239,
        0.069,
        0.084,
        0.692,
        blue,
        0,
        0,
        fixed,
        -0.75,
      );
      box(x + s * 0.819, 0.874, z + 0.51, 0.233, 0.081, 0.129, blue, 0.038);
      box(x + s * 0.85, 0.71, z - 0.389, 0.016, 0.032, 0.183, chrome);
      box(x + s * 0.847, 0.71, z + 0.48, 0.016, 0.031, 0.154, chrome);
      box(
        x + s * 0.577,
        0.638,
        z + 1.662,
        0.346,
        0.077,
        0.058,
        0xebf4fa,
        0.023,
        0.21 * s,
      );
      box(
        x + s * 0.525,
        0.632,
        z - 1.723,
        0.391,
        0.096,
        0.06,
        0xb51f22,
        0.019,
        -0.14 * s,
      );
      box(
        x + s * 0.48,
        0.762,
        z + 1.205,
        0.014,
        0.014,
        0.78,
        0x18488c,
        0,
        0.11 * s,
        fixed,
        0.13,
      );
    }
    box(x, 0.45, z + 1.717, 0.883, 0.192, 0.066, ink, 0.028);
    for (let i = 0; i < 3; i++)
      box(x, 0.399 + 0.047 * i, z + 1.757, 0.802, 0.011, 0.01, chrome);
    block(x, 0.545, z, 1.62, 0.71, 3.38);
    block(x, 1.09, z - 0.39, 1.38, 0.46, 1.72);
  }
  function lamp(x, z) {
    cyl(x, 0.181, z, 0.21, 0.073, ink);
    cyl(x, 0.985, z, 0.019, 1.566, 0xbc9051);
    cyl(x, 1.681, z, 0.316, 0.317, 0xd3ab76, 0.191);
    cyl(x, 1.528, z, 0.308, 0.021, light);
  }
  // Capas del basamento, adoquines, jardín y espacios interiores.
  box(0, -0.29, 0, 10.9, 0.52, 8.55, 0xb2aaa3, 0.057);
  box(0, -0.49, 0, 10.65, 0.23, 8.34, 0x8f877d, 0.1);
  box(0, -0.06, 0, 10.88, 0.105, 8.53, 0xccc1ae, 0.04);
  for (let a = 0; a < 10; a++)
    for (let b = 0; b < 8; b++)
      box(
        -4.86 + a * 1.08,
        -0.018,
        -3.7275 + b * 1.065,
        1.07,
        0.038,
        1.055,
        [0xe5dccc, 0xd9cdbb, 0xded5c7][Math.floor(rng() * 3)],
      );
  box(0.42, 0.06, -0.78, 8.18, 0.12, 5.19, 0xa07a5a);
  for (let i = 0; i < 23; i++)
    box(
      0.42,
      0.126,
      -3.25 + i * 0.223,
      8.14,
      0.02,
      0.215,
      [0xc18a59, 0xbb8054, 0xd6a26c, 0xcb986a][i % 4],
    );
  box(0.42, 1.24, -3.4, 8.31, 2.51, 0.19, stone);
  box(
    -3.64,
    1.17,
    space === 0 ? -1.59 : -0.8,
    0.19,
    2.35,
    space === 0 ? 3.78 : 5.36,
    stone,
  );
  box(4.5, 1.2, -0.85, 0.2, 2.4, 5.25, white);
  box(-0.71, 1.02, -2.26, 0.14, 1.97, 2.25, stone);
  box(2.01, 1.18, -2.17, 0.16, 2.35, 2.45, stone);
  // Frente abierto con listones de madera, puerta y porche.
  for (const x of [space === 0 ? -2.42 : -3.65, -0.64, 1.39, 4.5])
    box(x, 1.09, 1.83, 0.23, 2.19, 0.27, stone);
  box(0.43, 2.15, 1.83, 8.38, 0.24, 0.34, stone);
  if (space === 0) {
    box(-4.06, 2.15, 1.83, 0.68, 0.24, 0.34, stone);
    box(-4.42, 1.09, 1.83, 0.18, 2.19, 0.29, stone);
  }
  box(0.38, 2.22, 2.04, 2.55, 0.18, 0.98, white);
  const door = new T.Group();
  door.position.set(-0.455, 0, 1.83);
  group.add(door);
  box(0.735, 1.03, 0, 1.47, 2.06, 0.15, 0x95603b, 0, 0, door);
  for (let k = 0; k < 11; k++)
    box(
      0.735,
      0.091 + k * 0.189,
      0.08,
      1.435,
      0.174,
      0.024,
      [oak, 0xad7247, 0xa56b40][k % 3],
      0,
      0,
      door,
    );
  box(1.275, 1.07, 0.126, 0.047, 0.69, 0.067, 0x202532, 0.015, 0, door);
  led(0.36, 2.1, 2.27, 1.66, 0.05, 0.04);
  box(0.34, 0.07, 2.18, 2.13, 0.14, 0.67, stone, 0.024);
  for (let k = 0; k < 12; k++)
    box(1.52 + 0.228 * k, 1.04, 1.89, 0.097, 2.08, 0.18, oak);
  for (let k = space === 0 ? 8 : 0; k < 9; k++)
    box(-3.52 + k * 0.15, 1.04, 1.84, 0.068, 2.08, 0.11, oak);
  for (let k = 0; k < 3; k++)
    box(-2.38 + 0.838 * k, 1.037, 1.85, 0.035, 2.04, 0.055, ink);
  box(-1.64, 0.22, 1.8, 1.92, 0.18, 0.12, ink);
  box(3.29, 2.476, -2.12, 2.91, 0.14, 2.82, 0xe1dcd2);
  for (let i = 0; i < 6; i++)
    box(2.1 + 0.471 * i, 2.56, -2.12, 0.466, 0.045, 2.79, 0xdbd6cd);
  box(3.31, 2.785, -2.17, 0.09, 0.53, 0.09, ink);
  box(3.31, 2.593, -2.17, 0.68, 0.04, 0.42, ink);
  box(
    3.31,
    3.007,
    -2.17,
    1.31,
    0.083,
    0.829,
    0x787979,
    0.036,
    -0.28,
    fixed,
    0.31,
  );
  box(
    3.31,
    3.057,
    -2.17,
    1.38,
    0.078,
    0.89,
    0xe6edf1,
    0.039,
    -0.28,
    fixed,
    0.31,
  );
  // Control, CCTV y alarma con sensores.
  for (let k = 0; k < 3; k++)
    box(0.26, 0.011, 2.813 + k * 0.535, 1.58, 0.018, 0.476, 0xd7c9b5, 0.009);
  for (let k = 0; k < 3; k++)
    box(-1.77 + k * 0.591, 1.051, 1.807, 0.556, 1.86, 0.023, glass);
  box(1.222, 1.02, 1.83, 0.28, 2.04, 0.27, stone);
  box(0.17, 2.155, 2.451, 0.248, 0.21, 0.191, ink, 0.022);
  box(1.067, 1.115, 1.825, 0.25, 2.13, 0.124, 0x654530);
  // Los equipos móviles y sus indicadores se montan en equipment.js.
  // Diferenciar la distribución, el mobiliario y el equipo de cada espacio.
  desk(0.62, -2.67);
  shelves(3.12, -3.27, 1.81);
  if (space === 0) {
    sofa(-2.09, -2.38, 2.38, 0xf5dfbe);
    box(-2.113, 0.155, -0.92, 2.52, 0.026, 1.58, 0x9c8c73);
    cyl(-2.13, 0.346, -0.95, 0.34, 0.39, 0x824728);
    cyl(-2.13, 0.56, -0.95, 0.511, 0.055, 0xe1b282);
    pot(-2.255, 0.59, -0.95, 0.39);
    box(-1.918, 0.611, -1.082, 0.225, 0.043, 0.285, white, 0, 0.13);
    box(-1.903, 0.639, -1.082, 0.222, 0.021, 0.291, 0x253345, 0, 0.07);
    lamp(-3.203, -1.5);
    box(-2.11, 0.17, -0.95, 2.34, 0.009, 1.431, 0xddd1be);
    for (let i = 0; i < 17; i++)
      box(-3.19 + i * 0.135, 0.176, -0.95, 0.012, 0.006, 1.43, 0xa9977f);
    for (const x of [2.26, 3.09, 3.92]) {
      box(x, 0.57, 0.04, 0.8, 0.94, 0.72, 0xd69b5d);
      box(x, 1.054, 0.04, 0.83, 0.067, 0.79, white);
      box(x, 0.84, 0.42, 0.28, 0.044, 0.035, ink);
    }
    box(2.481, 1.099, 0.05, 0.571, 0.033, 0.41, 0x878c8e, 0.012);
    box(2.481, 1.116, 0.05, 0.508, 0.009, 0.344, ink);
    cyl(2.5, 1.25, -0.19, 0.021, 0.31, 0xbabfc7);
    box(2.5, 1.389, -0.096, 0.042, 0.044, 0.193, 0xbabfc7, 0.015);
    cyl(3.39, 1.1, 0.05, 0.21, 0.075, 0x4f633a, 0.25);
    for (let i = 0; i < 7; i++)
      solid(
        new T.SphereGeometry(0.082, 10, 8),
        i % 2 ? 0xf3ae26 : 0xdf4b11,
        3.39 + Math.cos(i) * 0.119,
        1.16 + (i === 6 ? 0.074 : 0),
        0.05 + Math.sin(i) * 0.119,
      );
    for (const x of [2.765, 3.72]) {
      cyl(x, 0.713, 0.953, 0.243, 0.101, oak);
      cyl(x, 0.46, 0.953, 0.042, 0.52, ink);
      cyl(x, 0.173, 0.953, 0.219, 0.055, ink);
    }
    car(-3.43, 2.14);
    box(-2.15, 1.57, -3.264, 1.67, 0.97, 0.06, 0x654839);
    box(-2.15, 1.57, -3.225, 1.58, 0.89, 0.028, white);
    box(-2.15, 1.57, -3.207, 1.39, 0.72, 0.014, 0x628097);
    cyl(-1.92, 1.66, -3.193, 0.18, 0.015, 0xffc877, 0.18, Math.PI / 2);
    box(-2.15, 1.336, -3.18, 1.39, 0.252, 0.014, 0x354a58);
    for (let i = 0; i < 12; i++)
      box(-3.53, 1.22, -3.17 + i * 0.202, 0.065, 2.26, 0.108, oak);
    led(-3.46, 2.31, -1.995, 0.05, 0.05, 2.47);
  } else if (space === 1) {
    shelves(-2.18, -3.27, 2.4);
    box(-2.12, 0.65, -0.34, 2.41, 1.08, 0.8, 0xb07d54, 0.04);
    box(-2.12, 1.194, -0.34, 2.58, 0.08, 0.95, white, 0.03);
    box(-2.42, 1.42, -0.31, 0.55, 0.41, 0.11, ink, 0.02, 0, fixed, -0.29);
    for (let i = 0; i < 3; i++) {
      box(3.27, 0.58, -1.62 + i * 1.09, 1.69, 0.91, 0.62, 0xa36a47);
      for (let j = 0; j < 5; j++)
        box(
          2.66 + j * 0.29,
          1.213,
          -1.57 + i * 1.09,
          0.23,
          0.36,
          0.34,
          [0xfa9b46, 0x38707c, white][i],
        );
    }
    for (let i = 0; i < 12; i++)
      box(
        -3.38 + i * 0.23,
        2.19,
        2.264,
        0.24,
        0.14,
        1.04,
        i % 2 ? white : 0x134da4,
        0,
        0,
        fixed,
        0.3,
      );
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 2; k++)
        box(
          -3.7 + j * 0.79,
          0.394 + k * 0.72,
          2.64,
          0.743,
          0.736,
          0.75,
          0xb87c4c,
          0.023,
        );
    pot(-1.66, 0.02, 2.56, 1.42);
  } else {
    desk(-2.13, -2.65, 1);
    desk(-2.13, -0.53, 1);
    box(3.32, 0.74, -0.56, 1.24, 0.085, 2.46, 0xb8865c, 0.035);
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        box(3.32 + s * 0.41, 0.41, -0.56 + j * 0.95, 0.08, 0.67, 0.07, ink);
        box(
          3.32 + s * 0.84,
          0.465,
          -0.56 + j * 0.56,
          0.47,
          0.105,
          0.51,
          0x244d6f,
          0.052,
        );
        box(
          3.32 + s * 1.03,
          0.716,
          -0.56 + j * 0.56,
          0.098,
          0.48,
          0.53,
          0x244d6f,
          0.044,
        );
      }
    for (const s of [-1, 1]) {
      pot(-2.88 + s * 0.94, 0.12, 2.4, 1.47);
      box(-2.88 + s * 0.94, 0.1, 2.4, 1.04, 0.2, 0.92, stone);
    }
    for (let k = 0; k < 4; k++)
      box(-2.88, 0.077, 2.24 + 0.54 * k, 1.38, 0.13, 0.502, white);
  }
  box(-3.06, 0.48, 0.05, 0.49, 0.94, 0.48, oak, 0.026);
  pot(1.85, 0.12, 1.14);
  if (space !== 0) pot(-3.23, 0.14, 0.98, 0.76);
  // Plantas tropicales, jardineras y portón corredizo.
  for (const side of [-1, 1]) {
    const x = side * 5;
    box(x, 0.167, -0.21, 0.77, 0.34, 7.87, 0x947c64);
    box(x, 0.325, -0.21, 0.67, 0.08, 7.66, 0x424625);
    for (let j = 0; j < 14; j++)
      garden(
        x,
        -3.78 + j * (side === 1 ? 0.54 : 0.564),
        0.35,
        0.7 + rng() * 0.74,
      );
    for (let k = 0; k < 2; k++)
      garden(
        x + (side === 1 && k === 0 ? 0.2 : 0),
        -2.79 + k * (side === 1 ? 3.12 : 3.94),
        0.35,
        0.84 + rng() * 0.225,
        true,
      );
  }
  for (let i = 0; i < 17; i++)
    garden(-4.45 + i * 0.54, -3.842, 0, 0.77 + rng() * 0.62);
  box(3.426, 0.171, 2.55, 3.04, 0.36, 0.71, 0xae9b82);
  for (let k = 0; k < 8; k++)
    garden(2.24 + k * 0.37, 2.57, 0.36, 0.67 + rng() * 0.34);
  // Murete perimetral al lado derecho de la entrada.
  box(3.48, 0.341, 4.024, 3.67, 0.68, 0.195, stone, 0.014);
  box(3.48, 0.708, 4.024, 3.74, 0.069, 0.244, 0xa59482, 0.012);
  for (const x of [-4.821, -1.41])
    box(x, 0.67, 3.998, 0.226, 1.35, 0.28, stone);
  for (const x of [-4.821, -1.41]) {
    box(x, 1.373, 3.998, 0.269, 0.064, 0.324, 0xa59482, 0.018);
    if (x < -4) continue;
    box(x, 1.048, 4.158, 0.146, 0.213, 0.067, ink, 0.013);
    led(x, 1.014, 4.19, 0.12, 0.082, 0.012);
  }
  box(-1.49, 0.015, 4.245, 6.35, 0.024, 0.067, ink);
  const gate = new T.Group();
  group.add(gate);
  gate.position.z = 0.292;
  for (let i = 0; i < 10; i++)
    box(
      -3.112,
      0.127 + i * 0.121,
      3.975,
      3.233,
      0.096,
      0.079,
      0x313236,
      0,
      0,
      gate,
    );
  for (const x of [-4.67, -3.1, -1.54])
    box(x, 0.65, 3.966, 0.069, 1.212, 0.11, ink, 0, 0, gate);
  for (const x of [-4.79, -1.39, 1.45, 4.81]) {
    box(x, 0.31, 3.55, 0.125, 0.61, 0.125, ink);
    led(x, 0.63, 3.55, 0.133, 0.09, 0.133);
  }
  for (const x of [space === 0 ? -2.42 : -3.43, -0.37, 1.51, 4.18]) {
    box(x, 1.54, 2.024, 0.101, 0.306, 0.085, ink, 0.012);
    led(x, 1.396, 2.045, 0.097, 0.035, 0.081);
    led(x, 1.691, 2.045, 0.097, 0.033, 0.081);
  }
  const mesh = new T.Mesh(mergeGeometries(geom, false), surface);
  mesh.castShadow = mesh.receiveShadow = true;
  fixed.add(mesh);
  for (const g of geom) g.dispose();
  return { group, gate, door };
}
