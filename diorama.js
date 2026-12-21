import * as T from "three";
import { layoutPins } from "./pins.js";
import { equipment } from "./equipment.js";
import { trials } from "./trials.js";
import { architecture } from "./architecture.js";

// Posiciones ligadas a los equipos, en el mismo sistema local que la maqueta.
const anchors = [
  [0.15, 2.32, 2.63],
  [-3.06, 1.54, 0.05],
  [3.31, 3.44, -2.17],
  [0.62, 1.78, -2.67],
  [-4.821, 1.43, 4.155],
  [4.52, 2.03, 2.04],
  [1.24, 1.44, 2.05],
  [3.4, 1.43, 4.045],
  [-1.55, 1.58, 1.39],
  [1.35, 1.61, -2.5],
].map((v) => new T.Vector3(...v));
export function mount(stage, pins, reduced) {
  const canvas = stage.querySelector("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) throw Error("WebGL 2 no disponible");
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(2, Math.max(1.3, devicePixelRatio || 1)));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    view = new T.OrthographicCamera(-8, 8, 6, -6, 0.1, 80);
  const sky = new T.HemisphereLight(0xfffaff, 0xffe2da, 1.93);
  const sun = new T.DirectionalLight(0xfff1d8, 2.06);
  sun.position.set(-3.9, 9, 5.8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
    near: 0.1,
    far: 29,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00038;
  sun.shadow.normalBias = 0.021;
  sun.shadow.radius = 4;
  const rim = new T.DirectionalLight(0xc7e2ff, 0.85);
  rim.position.set(4, 3, -7);
  scene.add(sky, sun, rim);
  const kit = equipment(scene);
  const bulbs = [
    [-2.33, 2, -1.56],
    [0.47, 2.7, -1.37],
    [3.3, 1.87, -0.48],
    [0.12, 1.8, 3.1],
    [-4.1, 0.82, 2.68],
    [3.73, 0.78, 3.09],
  ].map((p, i) => {
    const bulb = new T.PointLight(0xffb060, 1.27, i > 3 ? 2.4 : 5.4);
    bulb.position.set(...p);
    scene.add(bulb);
    return bulb;
  });
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 512;
  shadowCanvas.height = 512;
  const ctx = shadowCanvas.getContext("2d");
  ctx.filter = "blur(22px)";
  ctx.fillStyle = "#291e30b5";
  ctx.fillRect(67, 67, 378, 378);
  ctx.filter = "blur(8px)";
  ctx.fillStyle = "#18122e99";
  ctx.fillRect(79, 79, 354, 354);
  const shade = new T.Mesh(
    new T.PlaneGeometry(14.74, 11.7),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(shadowCanvas),
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(0.2, -0.63, -0.07);
  scene.add(shade);
  const cones = new T.Group();
  scene.add(cones);
  const points = [
    [0.15, 2.1, 2.79],
    [-1.05, 0.024, 4.22],
    [1.41, 0.024, 4.22],
    [0.66, 0.024, 2.79],
    [-0.55, 0.024, 2.79],
  ];
  const g = new T.BufferGeometry().setFromPoints(
    points.map((p) => new T.Vector3(...p)),
  );
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 2, 3, 1, 3, 4]);
  cones.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        color: 0x2342ff,
        opacity: 0.24,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ),
  );
  const edges = new T.LineSegments(
    new T.EdgesGeometry(g),
    new T.LineBasicMaterial({
      color: 0x4274ff,
      transparent: true,
      opacity: 0.78,
    }),
  );
  cones.add(edges);
  // En el cruce del lente, la cámara parte a la altura del acceso.
  let approach = 0;
  let moveX = 0,
    moveY = 0,
    offsetX = 0,
    offsetY = 0,
    sw = 0,
    sh = 0;
  function passage(value, x = 0, y = 0) {
    if (value === approach) return;
    if (!approach || !value) {
      // Usar toda la pantalla en el vuelo sin alterar el encuadre final del visor.
      offsetX = value ? stage.offsetLeft : 0;
      offsetY = value ? stage.offsetTop : 0;
      sw = value ? document.body.clientWidth : w;
      sh = value ? document.body.clientHeight : h;
      stage.style.overflow = value ? "visible" : "";
      if (value) {
        canvas.style.cssText =
          "position:absolute;left:" +
          -offsetX +
          "px;top:" +
          -offsetY +
          "px;width:" +
          sw +
          "px;height:" +
          sh +
          "px";
      } else canvas.removeAttribute("style");
      renderer.setSize(sw, sh, false);
    }
    approach = value;
    moveX = x * value;
    moveY = y * value;
    const fade = Math.max(0, 1 - value * 5);
    for (const child of cones.children)
      child.material.opacity = fade * (child.isMesh ? 0.24 : 0.78);
    wake();
  }
  const entrance = new T.Vector3(0.27, 1.32, 1.91);
  const start = 0.49;
  let angle = start,
    yaw = start,
    tilt = 0.635,
    pitch = 0.635,
    zoom = 1,
    mag = 1,
    selection = -1,
    space = -1;
  let w = 0,
    h = 0,
    unit = 1,
    home,
    queued = false,
    prev = 0,
    lastGate = 0;
  const center = new T.Vector3(0, 1.28, 0),
    proj = new T.Vector3(),
    desired = new T.Vector3();
  function build(s) {
    if (space === s) return;
    if (home) {
      scene.remove(home.group);
      const materials = new Set();
      home.group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          materials.add(o.material);
        }
      });
      for (const m of materials) m.dispose();
    }
    home = architecture(s);
    scene.add(home.group);
    space = s;
    renderer.shadowMap.needsUpdate = true;
    reset();
    wake();
  }
  function night(on) {
    sky.color.setHex(on ? 0x79a8fa : 0xfffaff);
    sky.intensity = on ? 0.77 : 1.55;
    sun.color.setHex(on ? 0x7eabff : 0xffeace);
    sun.intensity = on ? 0.74 : 2.45;
    rim.intensity = on ? 0.56 : 0.75;
    sky.groundColor.setHex(on ? 0x634947 : 0xffe2ce);
    bulbs.forEach(
      (light, i) => (light.intensity = (on ? 6.35 : 1.12) * (i > 3 ? 0.27 : 1)),
    );
    wake();
  }
  function reset() {
    yaw = start;
    pitch = 0.635;
    zoom = 1;
    wake();
  }
  function rotate(dx) {
    if (selection !== -1) return;
    yaw += dx;
    wake();
  }
  let lastDoor = 0;
  let showPoints = true,
    mode = 0,
    flight = null;
  // La pose general se mantiene independiente de los planos de demostración.
  const pose = {
    look: center.clone(),
    yaw: start,
    pitch: 0.635,
    span: 14.56,
    clearance: 25.9,
  };
  function overview() {
    return (
      Math.max(
        14.56,
        (w / Math.max(1, h)) * (11.55 + Math.max(0, tilt - 0.7) * 5),
      ) / mag
    );
  }
  function markers(visible) {
    showPoints = visible;
    cones.visible = visible && selection < 0;
    wake();
  }
  function focus(i, next = 0) {
    if (i === selection && mode === next) return;
    const changed = selection !== i;
    selection = i;
    mode = next;
    const watching = i === 0 && next >= 3;
    drag = null;
    flight = {
      at: performance.now(),
      length: changed ? 780 : 570,
      look: pose.look.clone(),
      yaw: pose.yaw,
      pitch: pose.pitch,
      span: pose.span,
      clearance: pose.clearance,
    };
    if (watching) flight = null;
    cones.visible = (i === 0 && mode === 1) || (i < 0 && showPoints);
    kit.set(i, mode);
    wake();
  }
  function animateCamera(now) {
    const shot = selection < 0 ? null : trials[selection][mode].shot;
    const [x, y, z, width, height, direction, elevation, near] = shot || [
      center.x,
      center.y,
      center.z,
      overview(),
      0,
      angle,
      tilt,
      25.9,
    ];
    const span = Math.max(width, (height * w) / Math.max(1, h));
    const f = flight;
    const t =
      !f || reduced.matches
        ? 1
        : Math.min(1, Math.max(0, (now - f.at) / f.length));
    const ease = t * t * (3 - 2 * t);
    pose.look.set(x, y, z);
    pose.span = span;
    pose.yaw = direction;
    pose.pitch = elevation;
    pose.clearance = near;
    if (t >= 1) {
      flight = null;
      return;
    }
    const yawDelta = Math.atan2(
      Math.sin(direction - f.yaw),
      Math.cos(direction - f.yaw),
    );
    pose.yaw = f.yaw + yawDelta * ease;
    // Subir durante un giro amplio para que los muros no oculten el destino.
    pose.pitch =
      T.MathUtils.lerp(f.pitch, elevation, ease) +
      Math.sin(Math.PI * ease) * Math.min(0.32, Math.abs(yawDelta) * 0.14);
    pose.look.lerpVectors(f.look, pose.look, ease);
    pose.span = Math.exp(
      T.MathUtils.lerp(Math.log(f.span), Math.log(span), ease),
    );
    pose.clearance = T.MathUtils.lerp(f.clearance, near, ease);
  }
  function size() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    w = stage.clientWidth;
    h = stage.clientHeight;
    if (!approach) renderer.setSize(w, h, false);
    wake();
  }
  function placePins() {
    const coords = anchors.map((p, i) => {
      proj.copy(p);

      if (i === 0) proj.y += 0.36;
      proj.project(view);
      return {
        x: ((1 + proj.x) * (approach ? sw : w)) / 2 - offsetX,
        y: ((1 - proj.y) * (approach ? sh : h)) / 2 - offsetY,
      };
    });
    layoutPins(pins, coords, w, h);
  }
  function render(t) {
    queued = false;
    if (!home || !stage.clientWidth || !w || !h) return;
    const dt = Math.min(0.09, (t - prev) / 1000);
    prev = t;
    const k = reduced.matches ? 1 : 1 - Math.exp(-15 * dt);
    angle += (yaw - angle) * k;
    tilt += (pitch - tilt) * k;
    mag += (zoom - mag) * k;
    if (selection === 0 && mode >= 3) return;
    animateCamera(t);
    stage.classList.toggle("returning", !!flight && selection < 0);
    const running = kit.tick(t, k, reduced.matches);
    desired.copy(pose.look).lerp(entrance, approach);
    const heading = pose.yaw - 0.055;
    const a =
      0.055 + Math.atan2(Math.sin(heading), Math.cos(heading)) * (1 - approach);
    const elev = pose.pitch * (1 - approach) + 0.085 * approach;
    const gateX = selection === 4 && mode === 1 ? 3.12 : 0;
    home.gate.position.x += (gateX - home.gate.position.x) * k;
    const swing = selection === 6 && mode === 1 ? 1.2 : 0;
    home.door.rotation.y += (swing - home.door.rotation.y) * k;
    if (
      Math.abs(home.gate.position.x - lastGate) > 0.016 ||
      Math.abs(home.door.rotation.y - lastDoor) > 0.01
    ) {
      lastDoor = home.door.rotation.y;
      lastGate = home.gate.position.x;
      renderer.shadowMap.needsUpdate = true;
    }
    const width =
      T.MathUtils.lerp(pose.span, overview(), approach) /
      Math.pow(5.65, approach);
    view.near = 26 - T.MathUtils.lerp(pose.clearance, 25.9, approach);
    unit = width / w;
    view.left = -(w / 2 + moveX + offsetX) * unit;
    view.right = view.left + (approach ? sw : w) * unit;
    view.top = (h / 2 + moveY + offsetY) * unit;
    view.bottom = view.top - (approach ? sh : h) * unit;
    view.position
      .set(
        Math.sin(a) * Math.cos(elev),
        Math.sin(elev),
        Math.cos(a) * Math.cos(elev),
      )
      .multiplyScalar(26)
      .add(desired);
    view.lookAt(desired);
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    renderer.render(scene, view);
    if (approach < 0.32 && selection < 0) placePins();
    if (
      running ||
      flight ||
      Math.abs(yaw - angle) +
        Math.abs(pitch - tilt) +
        Math.abs(zoom - mag) +
        Math.abs(swing - home.door.rotation.y) +
        Math.abs(gateX - home.gate.position.x) >
        0.001
    )
      wake();
  }
  function wake() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  }
  let drag;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || selection >= 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: yaw, b: pitch };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (selection >= 0 || !drag || drag.id !== e.pointerId) return;
    yaw = drag.a - ((e.clientX - drag.x) * 5.3) / w;
    pitch = T.MathUtils.clamp(
      drag.b + ((e.clientY - drag.y) * 2.2) / h,
      0.36,
      1.11,
    );
    wake();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (selection >= 0 || e.ctrlKey || e.metaKey || !e.deltaY) return;
      e.preventDefault();
      zoom = T.MathUtils.clamp(zoom * Math.exp(-0.0012 * e.deltaY), 0.88, 1.6);
      wake();
    },
    { passive: false },
  );
  canvas.ondblclick = () => {
    if (selection < 0) zoom = zoom > 1 ? 1 : 1.28;
    wake();
  };
  new ResizeObserver(size).observe(stage);
  size();
  return { build, rotate, reset, night, focus, wake, passage, markers };
}
