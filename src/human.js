import * as T from "three";
import {
  box,
  cyl,
  ball,
  group,
  batch,
  mesh,
  shape,
  steel,
  white,
  ink,
  cyan,
  orange,
  blue,
} from "./room.js";
const black = 0x181c25,
  silver = 0xbac2c9,
  alloy = 0x798595,
  wood = 0x9b4c24,
  top = 0x302f34;
export function labInterior(scene, cutaway = false) {
  const p = group(scene);
  box(p, 0xc2bfb9, 0, -3.55, 0, 34, 0.24, 32);
  for (let sign of [-1, 1]) {
    let wall = group(p, 0, 0, sign * 8.6);
    if (sign === 1) wall.rotation.y = Math.PI;
    box(wall, 0xe3dfd6, 0, 2, -1.33, 31, 11, 0.25);
    for (let i = -5; i <= 5; i++) {
      let x = i * 2.22;
      box(wall, black, x, -1.84, 0, 2.2, 3.22, 2.46);
      for (let j = 0; j < 3; j++) {
        box(wall, wood, x, -0.71 - j * 0.944, 1.19, 2.18, 0.908, 0.17, 0.04);
        box(
          wall,
          silver,
          x,
          -0.54 - j * 0.944,
          1.34,
          0.86,
          0.054,
          0.099,
          0.022,
        );
      }
      if (i % 2 === 0) box(wall, white, x, 2.13, -0.49, 0.14, 4.35, 1.34);
    }
    box(wall, top, 0, -0.09, 0, 24.6, 0.21, 2.76, 0.055);
    for (let y of [2.85, 4.22]) {
      box(wall, white, 0, y, -0.48, 24.55, 0.12, 1.35);
      box(wall, wood, 0, y, 0.22, 24.55, 0.085, 0.065);
      for (let i = -5; i < 6; i++)
        box(wall, 0x997854, i * 1.96, y + 0.28, -0.43, 1.05, 0.46, 0.85, 0.04);
    }
    for (let side of [-1, 1]) {
      let m = group(wall, side * 5.35, 0, 0.08);
      box(m, white, 0, 1.26, 0, 3.57, 2.5, 2.07, 0.1);
      box(m, black, 0, 1.32, 1.03, 3.35, 2.26, 0.14);
      for (let j of [-1, 1]) {
        box(m, 0x145174, 0.79 * j, 1.34, 1.14, 1.51, 2.1, 0.08);
        box(m, 0x24759b, 0.79 * j, 1.76, 1.19, 1.48, 0.92, 0.015);
        box(m, silver, 0.19 * j, 1.08, 1.24, 0.055, 0.58, 0.067);
      }
      box(m, cyan, 1.22, 1.25, 1.23, 0.37, 0.18, 0.025);
    }
    for (let j = 0; j < 9; j++) {
      let x = (j - 4) * 0.58;
      cyl(wall, j % 3 === 1 ? 0x734820 : white, x, 0.42, 0.41, 0.204, 0.84);
      cyl(wall, j % 2 ? blue : 0xaf3630, x, 0.9, 0.41, 0.139, 0.134);
      cyl(wall, 0xddd7b2, x, 0.4, 0.41, 0.21, 0.32);
    }
  }
  if (!cutaway)
    for (let i = -1; i <= 1; i++)
      cyl(p, alloy, 0, 7.3, i * 2, 0.36, 25).rotation.z = 1.571;
  for (let x of cutaway ? [-14, 14] : [-8, 8])
    box(p, 0xe3dfd6, x, 2, 0, 0.22, 12, 21);
  batch(p);
}
const vec = (...x) => new T.Vector3(...x),
  up = vec(0, 1, 0);
function link(parent, radius) {
  const g = group(parent);
  cyl(g, silver, 0, 0, 0, radius, 1, radius * 0.85);
  cyl(g, black, 0, 0.31, 0, radius * 0.98, 0.085);
  cyl(g, white, 0, -0.16, 0, radius * 1.02, 0.42);
  return (a, b) => {
    let v = b.clone().sub(a);
    g.position.lerpVectors(a, b, 0.5);
    g.scale.y = v.length();
    g.quaternion.setFromUnitVectors(up, v.normalize());
  };
}
export function humanoid(scene) {
  const root = group(scene),
    body = group(root),
    head = group(root, 0, 4.48, -3.2);
  box(body, silver, 0, -2.93, -3.58, 2.44, 0.81, 1.98, 0.24);
  box(body, black, 0, -2.55, -3.58, 2.31, 0.14, 1.77, 0.09);
  box(body, black, 0, 0.64, -3.83, 1.2, 6.51, 0.84, 0.14);
  box(body, black, 0, 0.02, -3.29, 0.68, 4.97, 0.64, 0.07);
  for (let j of [-1, 1]) {
    box(body, alloy, j * 0.43, 0.25, -3.41, 0.08, 5.22, 0.08);
    cyl(body, black, j * 1.12, -3.13, -3.58, 0.31, 0.24).rotation.z = 1.57;
    ball(body, alloy, j * 0.99, 3.24, -3.2, 0.365);
  }
  cyl(body, 0xd64b30, 0, 3.99, -3.85, 0.164, 0.18);
  ball(body, black, 0, 2.5, -3.22, 0.87, 1.14, 0.61);
  cyl(body, silver, 0, 2.86, -3.17, 0.61, 1.18, 0.95);
  box(body, black, 0, 3.34, -2.65, 1.32, 0.43, 0.36, 0.17);
  box(body, 0x446dfc, 0, 3.39, -2.454, 0.66, 0.052, 0.027);
  cyl(body, black, 0, 3.83, -3.22, 0.24, 0.75);
  ball(head, black, 0, 0, 0, 0.49, 0.67, 0.486);
  ball(head, 0x101824, 0, 0.014, 0.316, 0.422, 0.347, 0.253);
  for (let j of [-1, 1])
    ball(head, 0x61aaff, 0.16 * j, 0.02, 0.545, 0.074, 0.037, 0.028);
  const rest = link(body, 0.235),
    fore = link(body, 0.2);
  let shoulder = vec(0.98, 3.24, -3.2),
    elbow = vec(1.55, 1.5, -3.04),
    hand = vec(1.49, 0.87, -1.6);
  rest(shoulder, elbow);
  fore(elbow, hand);
  ball(body, black, ...elbow.toArray(), 0.28);
  ball(body, black, ...hand.toArray(), 0.215);
  for (let j of [-1, 1])
    box(body, black, hand.x + j * 0.134, 0.76, -1.36, 0.08, 0.17, 0.42, 0.025);
  batch(body);
  batch(head);
  const arm = group(scene),
    upper = link(arm, 0.267),
    lower = link(arm, 0.229);
  const hinge = ball(arm, black, 0, 0, 0, 0.319),
    joint = ball(arm, alloy, 0, 0, 0, 0.24);
  const cover = cyl(arm, silver, 0, 0, 0, 0.257, 0.68);
  cover.rotation.z = Math.PI / 2;
  const eye = new T.PerspectiveCamera(65, 1, 0.035, 52);
  scene.add(eye);
  root.traverse((m) => m.layers.set(2));
  arm.traverse((m) => m.layers.set(1));
  return {
    eye,
    pose(s, tool) {
      root.position.x = 0.98 + s.x * 0.78;
      let a = vec(root.position.x - 0.98, 3.24, -3.2);
      let b = vec(0, 1.25, 0)
        .applyQuaternion(tool.quaternion)
        .add(tool.position);
      let dir = b.clone().sub(a),
        length = dir.length();
      dir.normalize();
      const outward = vec(-1, -0.45, 0);
      outward.addScaledVector(dir, -outward.dot(dir)).normalize();
      const mid = a
        .clone()
        .lerp(b, 0.5)
        .addScaledVector(
          outward,
          Math.sqrt(Math.max(0, 2.76 ** 2 - (length / 2) ** 2)),
        );
      upper(a, mid);
      lower(mid, b);
      hinge.position.copy(mid);
      cover.position.copy(mid);
      joint.position.copy(b);
      head.rotation.y = Math.atan2(s.x - root.position.x, 3.2 + s.z);
      head.rotation.x = 0.34;
      eye.position.set(root.position.x, 4.54, -2.74);
      eye.lookAt(s.x * 0.71, 0.64 + s.y * 0.22, s.z * 0.7);
    },
  };
}
