// Se usa el mismo espaciado en la vista en vivo y las imágenes sin WebGL.
export function layoutPins(pins, coords, w, h) {
  const margin = 24,
    clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  // Mantener blancos táctiles separados incluso cuando dos equipos coinciden en perspectiva.
  for (let iter = 0; iter < 14; iter++) {
    coords.forEach((p, i) => {
      for (let j = 0; j < i; j++) {
        const q = coords[j],
          dx = p.x - q.x,
          dy = p.y - q.y;
        if (Math.abs(dx) > 46 || Math.abs(dy) > 46) continue;
        if (Math.abs(dx) > Math.abs(dy)) {
          const d = (47 - Math.abs(dx)) * 0.5 * Math.sign(dx || 1);
          p.x += d;
          q.x -= d;
        } else {
          const d = (47 - Math.abs(dy)) * 0.5 * Math.sign(dy || 1);
          p.y += d;
          q.y -= d;
        }
      }
    });
    for (const p of coords) {
      p.x = clamp(p.x, margin, w - margin);
      p.y = clamp(p.y, margin, h - margin);
    }
  }
  coords.forEach(({ x, y }, i) => {
    const pin = pins[i];
    pin.style.left = x + "px";
    pin.style.top = y + "px";
    pin.querySelector("em").style.translate =
      clamp(x, 78, w - 78) - x + "px " + (y < 61 ? 82 : 0) + "px";
  });
}
