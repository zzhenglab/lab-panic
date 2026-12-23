import { clamp } from "./play.js";
export function exercise(advanced = false, human = true) {
  const src = advanced ? [-1.72, 0.95] : [-1.72, 0];
  return {
    src,
    dst: advanced ? [1.72, -0.95] : [1.72, 0],
    x: advanced ? 0 : src[0],
    z: 0,
    y: 1.94,
    gap: 1.04,
    hold: false,
    action: "",
    done: false,
    advanced,
    path: null,
    spin: 0,
    human,
    view: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
  };
}
export const point = (s) => (s.hold ? s.dst : s.src);
export const offset = (s) => Math.hypot(point(s)[0] - s.x, point(s)[1] - s.z);
export function phase(s) {
  if (s.done) return s.y < 1.52 ? "retract" : s.spin >= 2 ? "done" : "mix";
  if (s.action) return s.action;
  if (s.hold && s.y < 1.52 && offset(s) > 0.125) return "lift";
  if (offset(s) > 0.125) return "align";
  if (s.pitch || s.roll) return "level";
  if (s.y > 0.768) return "lower";
  return s.hold ? "release" : "grip";
}
export function toggle(s) {
  if (s.done || s.action) return;
  const step = phase(s);
  if (step === "grip" || step === "release") {
    s.action = s.hold ? "opening" : "closing";
    s.path = null;
    return true;
  }
  return false;
}
export function move(s, dt, dx, dz, dy) {
  if (s.done) {
    if (s.y < 1.52) s.y = clamp(s.y + dy * dt * 1.36, 0.76, 1.52);
    else s.spin += dt;
    return;
  }
  if (s.action) {
    const closing = s.action === "closing";
    s.gap = clamp(s.gap + dt * (closing ? -1.86 : 1.86), 0.6, 1.04);
    {
      const t = Math.min(1, dt * 24),
        station = closing ? s.src : s.dst;
      s.x += (station[0] - s.x) * t;
      s.z += (station[1] - s.z) * t;
      s.y += (0.76 - s.y) * t;
    }
    if (s.gap === 0.6 && closing) {
      s.hold = true;
      s.action = "";
      s.x = s.src[0];
      s.z = s.src[1];
      s.y = 0.76;
    }
    if (s.gap === 1.04 && !closing) {
      s.hold = false;
      s.done = true;
      s.action = "";
      s.x = s.dst[0];
      s.z = s.dst[1];
      s.y = 0.76;
    }
    return;
  }
  if (dx || dz) s.path = null;
  const dist = offset(s);
  if (s.path) {
    if (dist < 0.035) {
      s.x = point(s)[0];
      s.z = point(s)[1];
      s.path = null;
    } else {
      dx = (point(s)[0] - s.x) / dist;
      dz = (point(s)[1] - s.z) / dist;
    }
  }
  let speed =
    (dt * (dist < 0.4 ? 0.8 : 2.15)) / Math.max(1, Math.hypot(dx, dz));
  let x = clamp(s.x + dx * speed, -2.47, 2.47),
    z = clamp(s.z + dz * speed, -1.46, 1.46);
  const horiz = Math.hypot(point(s)[0] - x, point(s)[1] - z);
  if (
    s.y >= 1.52 ||
    horiz <= 0.125 ||
    (!s.hold && dist > 0.125 && horiz <= dist)
  ) {
    s.x = x;
    s.z = z;
  }
  let limit = offset(s) > 0.125 || s.pitch || s.roll ? 1.52 : 0.76;
  s.y = clamp(s.y + dy * dt * 1.36, Math.min(s.y, limit), 2.67);
}
