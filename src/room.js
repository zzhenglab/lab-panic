import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const white = 0xf7f8f0,
  ink = 0x13263e,
  steel = 0xb8cdd8,
  blue = 0x1195dd,
  orange = 0xff7816,
  cyan = 0x19eeef,
  gold = 0xffc326,
  pink = 0xff3471;
let render,
  scene,
  cam,
  top,
  eyes,
  arm,
  bot,
  head,
  pet,
  bird,
  feet,
  wings,
  vacuum,
  brush,
  ring,
  route,
  bottles,
  held,
  spins,
  pixelCap = 1.75,
  base;
const mats = new Map(),
  geo = new Map();
function mesh(p, g, c, x, y, z) {
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.45,
        metalness: c === steel ? 0.32 : 0.03,
        emissive: c === cyan ? 0x0b7777 : 0,
      }),
    );
  const m = new T.Mesh(g, mats.get(c));
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function group(p, x = 0, y = 0, z = 0) {
  let m = new T.Group();
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
function shape(k, f) {
  if (!geo.has(k)) geo.set(k, f());
  return geo.get(k);
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  return mesh(
    p,
    shape([w, h, d, r].join(), () =>
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    ),
    c,
    x,
    y,
    z,
  );
}
function cyl(p, c, x, y, z, r, h, t = r) {
  return mesh(
    p,
    shape("c" + [t, r, h].join(), () => new T.CylinderGeometry(t, r, h, 18)),
    c,
    x,
    y,
    z,
  );
}
function ball(p, c, x, y, z, w, h = w, d = w) {
  let m = mesh(
    p,
    shape("s", () => new T.SphereGeometry(1, 16, 12)),
    c,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
function batch(p) {
  let by = new Map();
  p.updateWorldMatrix(true, true);
  let inv = p.matrixWorld.clone().invert();
  p.traverse((m) => {
    if (m.isMesh) {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      if (!by.has(m.material)) by.set(m.material, []);
      by.get(m.material).push(g);
    }
  });
  p.clear();
  by.forEach((list, mat) => {
    let m = new T.Mesh(mergeGeometries(list), mat);
    m.userData.batch = true;
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    list.forEach((g) => g.dispose());
  });
}
function rack(p, x, y, z) {
  const a = group(p, x, y, z);
  box(a, ink, 0, 0, 0, 0.76, 0.1, 0.41, 0.04);
  for (let i = -1; i <= 1; i++)
    for (let j of [-1, 1]) {
      cyl(a, white, i * 0.23, 0.22, j * 0.105, 0.087, 0.37);
      cyl(a, j < 0 ? pink : cyan, i * 0.23, 0.17, j * 0.105, 0.09, 0.22);
      cyl(a, j < 0 ? orange : blue, i * 0.23, 0.44, j * 0.105, 0.098, 0.09);
    }
  box(a, steel, 0, 0.25, 0, 0.79, 0.04, 0.43);
  return a;
}
function bench(p, w = 2.12) {
  box(p, ink, 0, 0.49, 0, w - 0.1, 0.96, 1.22, 0.05);
  for (let i of [-1, 1])
    for (let j of [0, 1]) {
      box(
        p,
        0xc96730,
        i * w * 0.24,
        0.36 + j * 0.41,
        0,
        w * 0.47,
        0.389,
        1.32,
        0.035,
      );
      box(
        p,
        steel,
        i * w * 0.24,
        0.46 + j * 0.41,
        0.68,
        w * 0.19,
        0.05,
        0.06,
        0.02,
      );
    }
  box(p, 0x304055, 0, 1, 0, w, 0.14, 1.43, 0.05);
}
function device(p, i) {
  bench(p);
  box(
    p,
    [gold, cyan, orange, blue, 0x48ef85][i],
    0,
    0.91,
    0.69,
    1.66,
    0.075,
    0.06,
  );
  if (i === 0) {
    box(p, white, 0, 1.14, 0, 1.83, 0.15, 1.04, 0.07);
    for (let x of [-0.45, 0.45]) rack(p, x, 1.26, 0);
    for (let x of [-0.88, 0.88]) box(p, steel, x, 1.7, -0.56, 0.09, 1.39, 0.09);
    box(p, white, 0, 2.37, -0.43, 1.94, 0.14, 0.42, 0.05);
    box(p, cyan, 0, 2.28, -0.33, 1.69, 0.06, 0.19);
  } else if (i === 1) {
    box(p, steel, 0, 1.38, 0, 1.65, 0.62, 1.08, 0.1);
    box(p, ink, 0, 1.702, 0, 1.45, 0.03, 0.94, 0.01);
    box(p, cyan, 0, 1.73, 0, 1.36, 0.05, 0.86, 0.02);
    box(p, ink, 0, 1.4, 0.54, 0.85, 0.28, 0.04);
    box(p, cyan, -0.13, 1.4, 0.57, 0.38, 0.13, 0.02);
    for (let j = 0; j < 4; j++)
      ball(p, white, -0.47 + j * 0.32, 1.76, Math.cos(j * 6.9) * 0.27, 0.075);
  } else if (i === 2) {
    box(p, white, 0, 1.33, 0, 1.65, 0.55, 1.19, 0.12);
    cyl(p, ink, 0, 1.64, 0, 0.56, 0.17);
    cyl(p, steel, 0, 1.76, 0, 0.48, 0.09);
    for (let j = 0; j < 8; j++)
      cyl(
        p,
        j % 2 ? orange : pink,
        0.36 * Math.cos(j * 0.785),
        1.82,
        0.36 * Math.sin(j * 0.785),
        0.087,
        0.13,
      );
    cyl(p, ink, 0, 1.87, 0, 0.15, 0.2);
    box(p, blue, 0, 1.36, 0.59, 0.78, 0.19, 0.04);
  } else if (i === 3) {
    box(p, white, 0, 1.74, 0, 1.68, 1.33, 1.13, 0.095);
    box(p, ink, 0, 1.79, 0.57, 1.46, 0.92, 0.04, 0.02);
    for (let j = 0; j < 12; j++) {
      let h = [
        0.1, 0.18, 0.64, 0.2, 0.05, 0.3, 0.07, 0.09, 0.42, 0.15, 0.24, 0.05,
      ][j];
      box(p, cyan, (j - 5.5) * 0.1, 1.43 + h / 2, 0.6, 0.06, h, 0.02);
    }
    box(p, blue, 0, 2.42, 0, 1.54, 0.09, 1.03, 0.04);
  } else {
    box(p, steel, 0, 1.15, 0, 1.74, 0.16, 1.05, 0.06);
    box(p, ink, 0, 1.24, 0, 1.56, 0.07, 0.96);
    for (let j = -3; j <= 3; j++)
      cyl(p, 0x68f8a1, 0, 1.29, j * 0.135, 0.058, 1.34).rotation.z = 1.571;
    for (let j of [-1, 1])
      box(p, white, j * 0.76, 1.51, -0.37, 0.16, 0.83, 0.22, 0.04);
    box(p, 0x47e994, 0, 1.91, -0.37, 1.68, 0.15, 0.22, 0.04);
  }
}
function character() {
  bot = group(scene);
  let b = group(bot);
  box(b, ink, 0, 0.29, 0, 0.97, 0.43, 0.84, 0.14);
  box(b, white, 0, 0.45, 0, 1, 0.29, 0.86, 0.12);
  box(b, cyan, 0, 0.33, 0.43, 0.55, 0.07, 0.06);
  for (let j of [-1, 1]) {
    cyl(b, ink, j * 0.485, 0.26, 0, 0.252, 0.17).rotation.z = 1.571;
    cyl(b, orange, j * 0.58, 0.26, 0, 0.164, 0.03).rotation.z = 1.571;
    ball(b, white, j * 0.49, 0.88, 0, 0.17, 0.17, 0.17);
    box(b, white, j * 0.52, 0.77, 0.25, 0.21, 0.23, 0.6, 0.1);
    box(b, ink, j * 0.49, 0.78, 0.59, 0.22, 0.23, 0.23, 0.055);
  }
  cyl(b, white, 0, 0.8, 0, 0.3, 0.56, 0.42);
  box(b, orange, 0, 0.85, 0.34, 0.29, 0.14, 0.07, 0.035);
  batch(b);
  head = group(bot, 0, 1.42, 0);
  box(head, white, 0, 0, 0, 1.13, 0.83, 0.87, 0.23);
  box(head, ink, 0, 0, 0.31, 1.02, 0.69, 0.38, 0.18);
  for (let j of [-1, 1]) {
    cyl(head, orange, j * 0.557, 0, 0, 0.225, 0.12).rotation.z = 1.571;
    ball(head, cyan, j * 0.2, 0.045, 0.5, 0.065, 0.131, 0.025);
  }
  ball(head, cyan, 0, -0.123, 0.5, 0.093, 0.049, 0.016);
  batch(head);
  held = rack(bot, 0, 0.83, 0.79);
  batch(held);
  pet = group(scene);
  vacuum = group(pet);
  cyl(vacuum, ink, 0, 0.095, 0, 0.55, 0.15);
  cyl(vacuum, cyan, 0, 0.155, 0, 0.555, 0.034);
  cyl(vacuum, white, 0, 0.206, 0, 0.56, 0.086, 0.53);
  cyl(vacuum, steel, 0, 0.25, 0, 0.4, 0.018);
  box(vacuum, ink, 0, 0.2, 0.539, 0.3, 0.09, 0.055, 0.025);
  box(vacuum, cyan, 0, 0.2, 0.57, 0.16, 0.036, 0.012);
  cyl(vacuum, ink, 0, 0.27, -0.399, 0.099, 0.095);
  cyl(vacuum, orange, 0, 0.321, -0.399, 0.09, 0.02);
  batch(vacuum);
  brush = group(vacuum, 0.32, 0.023, 0.32);
  for (let n = 0; n < 3; n++) {
    const a = (2 * Math.PI * n) / 3;
    box(
      brush,
      ink,
      0.14 * Math.sin(a),
      0,
      0.14 * Math.cos(a),
      0.055,
      0.03,
      0.28,
    ).rotation.y = a;
  }
  batch(brush);
  bird = group(pet);
  feet = [];
  wings = [];
  ball(bird, ink, 0, 0.46, 0, 0.32, 0.42, 0.3);
  ball(bird, white, 0, 0.42, 0.086, 0.277, 0.34, 0.25);
  for (let j of [-1, 1]) {
    feet.push(ball(pet, orange, j * 0.155, 0.077, 0.1, 0.12, 0.077, 0.16));
    ball(bird, orange, j * 0.13, 0.65, 0.22, 0.153, 0.132, 0.09);
    ball(bird, ink, j * 0.13, 0.656, 0.263, 0.118, 0.095, 0.083);
    ball(bird, white, j * 0.13, 0.69, 0.341, 0.027);
  }
  ball(bird, gold, 0, 0.539, 0.334, 0.098, 0.054, 0.071);
  batch(bird);
  for (let j of [-1, 1]) {
    const wing = group(bird, j * 0.25, 0.59, 0);
    ball(wing, ink, 0, -0.135, 0, 0.094, 0.22, 0.12);
    wings.push(wing);
  }
  arm = group(eyes);
  for (let j of [-1, 1]) {
    box(
      arm,
      white,
      j * 0.31,
      -0.32,
      -0.41,
      0.134,
      0.16,
      0.45,
      0.05,
    ).rotation.x = 0.24;
    box(arm, orange, j * 0.31, -0.27, -0.59, 0.14, 0.15, 0.08, 0.03);
    for (let k of [-1, 1])
      box(
        arm,
        ink,
        j * 0.31 + k * 0.055,
        -0.25,
        -0.69,
        0.037,
        0.076,
        0.17,
        0.013,
      );
  }
  batch(arm);
}
let cargo, ceiling, surf;
function campus(X, Z, level) {
  const deep = [0x117c99, 0x0a869b, 0x345675, 0x20749d, 0x156486, 0x354c76][
      level
    ],
    ice = level === 3;
  let deck = group(base, 0, -1.1, 0);
  box(deck, deep, 0, -0.23, 0, 80, 0.3, 80);
  surf = group(scene, 0, -1.1, 0);
  for (let i = 0; i < 240; i++) {
    let x = 19 * Math.sin(i * 7.33),
      z = 15 * Math.cos(i * 4.73);
    if (Math.abs(x) < X && Math.abs(z) < Z) continue;
    box(
      surf,
      i % 3 ? 0x399ab1 : 0x61b9c3,
      x,
      0,
      z,
      0.18 + (i % 9) * 0.09,
      0.012,
      0.046,
      0.005,
    );
  }
  batch(surf);
  for (let j of [-1, 1]) {
    let p = group(base, j * (X + 1.43), 0, 0);
    box(p, 0x465c73, 0, -0.32, 0, 2, 0.52, 2 * Z + 0.45, 0.12);
    for (let k = -Z; k < Z; k++) {
      box(p, 0x65798c, 0, -0.064, k + 0.5, 1.94, 0.05, 0.96);
      box(p, 0xffb445, j * 0.72, -0.029, k + 0.5, 0.1, 0.018, 0.62);
      if (k % 2 === 0) cyl(p, steel, j * 0.94, 0.36, k, 0.045, 0.86);
    }
    box(p, steel, j * 0.94, 0.76, 0, 0.1, 0.11, 2 * Z);
    for (let k of [-1, 1]) {
      let m = group(p, 0, 0, k * (Z - 1.14));
      box(m, 0x25384b, 0, 0.24, 0, 1.03, 0.56, 1.91, 0.09);
      for (let n = -1; n <= 1; n++) {
        let c = group(m, 0, 0.53, n * 0.59);
        cyl(c, steel, 0, 0.17, 0, 0.24, 0.45);
        cyl(c, orange, 0, 0.42, 0, 0.22, 0.09);
        cyl(c, ink, 0, 0.51, 0, 0.08, 0.13);
      }
      let isle = group(deck, j * (X + 5.6), -0.27, k * 3.86);
      cyl(isle, ice ? 0xdffaff : 0x446778, 0, 0, 0, 1.75, 1.22, 1.32);
      cyl(isle, ice ? white : 0x75b281, 0, 0.59, 0, 1.31, 0.25, 1.22);
      for (let n of [-1, 0, 1]) {
        cyl(isle, 0x775139, n * 0.56, 1, n * 0.37, 0.09, 0.75);
        cyl(
          isle,
          ice ? white : 0x24665c,
          n * 0.56,
          1.47,
          n * 0.37,
          0.51,
          n === 0 ? 2.1 : 1.42,
          0.025,
        );
      }
    }
    let ledge = group(base, 0, -0.45, j * (Z + 0.54));
    box(ledge, 0x3c5062, 0, 0, 0, X * 2 + 0.45, 0.53, 0.88, 0.08);
    for (let i = -X; i <= X; i++)
      box(ledge, steel, i, 0.29, 0, 0.61, 0.044, 0.24);
  }
  ceiling = group(scene);
  box(ceiling, 0x8295ad, 0, 4.72, 0, X * 2 + 1, 0.16, Z * 2 + 1);
  for (let j of [-1, 1]) {
    box(ceiling, 0x98afbd, j * X, 3.34, 0, 0.22, 2.75, Z * 2);
    box(ceiling, 0x97dff1, j * (X - 0.13), 3, 0, 0.03, 1.52, Z * 2);
    for (let k = -Z; k <= Z; k += 2)
      box(ceiling, white, j * (X - 0.09), 3, k, 0.1, 1.7, 0.12);
    cyl(ceiling, steel, j * 2.65, 4.29, 0, 0.2, Z * 2).rotation.x = Math.PI / 2;
    for (let k = -Z + 1; k < Z; k += 3)
      box(ceiling, white, j * 1.6, 4.25, k, 0.32, 0.07, 2.55);
  }
  box(ceiling, 0x9bb2c6, 0, 2, Z, 2 * X, 5, 0.24);
  box(ceiling, 0x8dc8e0, 0, 2.67, Z - 0.15, 2 * X, 2, 0.08);
  for (let k = -X; k <= X; k += 2)
    box(ceiling, white, k, 2.67, Z - 0.23, 0.15, 2.3, 0.15);
  box(ceiling, steel, 0, 4.1, -Z, 2 * X, 1.4, 0.17);
  batch(ceiling);
  ceiling.traverse((m) => {
    m.castShadow = false;
  });
}
export {
  box,
  cyl,
  ball,
  group,
  batch,
  mesh,
  shape,
  white,
  steel,
  ink,
  blue,
  cyan,
  orange,
  gold,
};
export function renderer() {
  if (!render) {
    render = new T.WebGLRenderer({
      canvas: document.querySelector("#lab"),
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    render.shadowMap.enabled = true;
    render.shadowMap.type = T.PCFShadowMap;
  }
  return render;
}
export function makeRoom(g) {
  renderer();
  if (scene)
    scene.traverse((m) => {
      if (m.userData.batch) m.geometry.dispose();
      if (m.isDirectionalLight) m.shadow.dispose();
    });
  const { X, Z, sites, level } = g;
  scene = new T.Scene();
  scene.background = new T.Color(0x85cfee);
  scene.fog = new T.Fog(0xcbe7ed, 25, 52);
  top = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 70);
  eyes = new T.PerspectiveCamera(76, 1, 0.04, 48);
  scene.add(eyes);
  const light = new T.DirectionalLight(0xffe4bc, 2.45);
  light.position.set(-5, 11, 4);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 32,
  });
  const shadowSize = g.touch ? 768 : 1024;
  light.shadow.mapSize.set(shadowSize, shadowSize);
  light.shadow.normalBias = 0.024;
  light.shadow.bias = -0.0003;
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xc0d6ed, 1.92));
  base = group(scene);
  campus(X, Z, level);
  const cool = level % 3 === 1,
    wood = level % 3 === 2;
  box(base, ink, 0, -0.32, 0, 2 * X + 1, 0.58, 2 * Z + 1, 0.14);
  for (let i = -X; i < X; i++)
    for (let j = -Z; j < Z; j++)
      box(
        base,
        (i + j) % 2
          ? cool
            ? 0x9bcddd
            : wood
              ? 0xe1b490
              : 0xcad8dc
          : cool
            ? 0xafdce3
            : wood
              ? 0xe8c6a3
              : 0xdde4df,
        i + 0.5,
        -0.057,
        j + 0.5,
        0.994,
        0.1,
        0.994,
      );
  for (let i of [-1, 1]) {
    let w = group(base, i * (X + 0.15), 0, 0);
    w.rotation.y = (-i * Math.PI) / 2;
    box(w, steel, 0, 1, -0.11, 2 * Z, 0.0 + 2, 0.22);
    box(w, ink, 0, 0.12, 0, 2 * Z, 0.24, 0.09);
    for (let j = -Z; j < Z; j += 2) {
      box(w, white, j + 1, 1.71, 0.05, 1.94, 0.72, 0.22, 0.06);
      box(w, wood ? orange : blue, j + 1, 1.45, 0.17, 1.88, 0.05, 0.03);
    }
    box(base, ink, 0, 0.1, i * Z, X * 2, 0.2, 0.14);
  }
  box(base, 0xa1bbc5, 0, 1.74, -Z - 0.3, 2 * X, 3.5, 0.45);
  box(base, 0x87cbec, 0, 2.35, -Z + 0.01, 2 * X, 1.95, 0.04);
  for (let i = -X; i < X; i++) {
    box(
      base,
      cool ? 0xe8f4ff : wood ? 0xf4985c : 0x76a9c0,
      i + 0.5,
      1.56,
      -Z + 0.065,
      0.98,
      1 + 0.58 * Math.cos(i * 5),
      0.06,
    );
    if (i % 2 === 0) box(base, white, i, 2.3, -Z + 0.12, 0.11, 2.2, 0.15);
  }
  box(base, white, 0, 3.42, -Z + 0.12, 2 * X, 0.16, 0.19);
  cyl(base, steel, 0, 3.73, -Z + 0.18, 0.17, 2 * X).rotation.z = Math.PI / 2;
  for (let j of [-1, 1]) {
    let p = group(base, j * (X - 0.97), 0, -Z + 0.77);
    bench(p, 1.76);
    for (let k = 0; k < 5; k++) {
      let x = (k - 2) * 0.31;
      cyl(p, [blue, white, gold, pink, cyan][k], x, 1.32, -0.03, 0.127, 0.45);
      cyl(p, ink, x, 1.59, -0.03, 0.088, 0.11);
    }
    box(p, white, 0, 1.88, -0.26, 1.69, 0.082, 0.85);
    for (let k = 0; k < 3; k++)
      box(
        p,
        k === 1 ? orange : steel,
        (k - 1) * 0.48,
        2.13,
        -0.26,
        0.43,
        0.41,
        0.55,
        0.03,
      );
  }
  bottles = [];
  spins = [];
  sites.forEach(({ x, z, angle }, i) => {
    let p = group(base, x, 0, z);
    p.rotation.y = angle;
    if (g.active.includes(i)) device(p, i);
    else {
      bench(p);
      if (i === 2) {
        box(p, 0x879da8, 0, 1.08, 0.04, 1.11, 0.04, 0.82);
        box(p, ink, 0, 1.11, 0.04, 0.93, 0.03, 0.69);
        cyl(p, steel, 0, 1.46, -0.43, 0.052, 0.76);
        box(p, steel, 0, 1.83, -0.22, 0.1, 0.1, 0.52);
        cyl(p, steel, 0, 1.76, 0.02, 0.06, 0.21);
      } else {
        box(p, ink, 0, 1.46, -0.21, 1.14, 0.76, 0.09, 0.04);
        box(p, 0x168bae, 0, 1.46, -0.15, 1.02, 0.65, 0.04);
        for (let k = 0; k < 5; k++)
          box(
            p,
            cyan,
            -0.35 + k * 0.17,
            1.35,
            -0.12,
            0.094,
            0.18 + k * 0.06,
            0.016,
          );
        box(p, white, 0, 1.1, 0.32, 0.85, 0.042, 0.29);
      }
    }
    let v = rack(scene, x, 2.04, z);
    batch(v);
    bottles.push(v);
    let q = group(scene, x, 2.3, z);
    for (let k of [-1, 1]) ball(q, cyan, k * 0.42, 0, 0, 0.102);
    spins.push(q);
  });
  batch(base);
  character();
  cargo = rack(eyes, 0, -0.31, -0.74);
  cargo.scale.setScalar(0.48);
  ring = mesh(
    scene,
    shape("ring", () => new T.RingGeometry(0.68, 0.79, 40)),
    gold,
    0,
    0.032,
    0,
  );
  ring.rotation.x = -Math.PI / 2;
  route = Array.from({ length: 11 }, () =>
    ball(scene, gold, 0, 0.055, 0, 0.087, 0.034, 0.087),
  );
  resize(g);
}
export function resize(g) {
  const W = innerWidth,
    H = innerHeight,
    a = W / H;
  render.setPixelRatio(
    Math.min(
      devicePixelRatio,
      Math.sqrt((g.touch ? 1050000 : 1750000) / (W * H)),
      pixelCap,
    ),
  );
  render.setSize(W, H, false);
  const pad = H < 550 && W > H ? 86 : g.touch ? 215 : 140;
  let h = Math.max(
    (2 * g.X + 0.8) / a,
    ((1.62 * g.Z + 2.15) * H) / Math.max(240, H - pad),
  );
  Object.assign(top, {
    left: (-h * a) / 2,
    right: (h * a) / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  top.position.set(0, 17, 13);
  top.lookAt(0, 0, 0);
  top.updateProjectionMatrix();
  eyes.aspect = a;
  eyes.fov = a < 0.9 ? 91 : 72;
  eyes.updateProjectionMatrix();
}
let slowFrames = 0;
export function adapt(g, dt) {
  if (!g.started || dt <= 0) return;
  slowFrames = Math.max(0, slowFrames + (dt > 0.031 ? 1 : -0.45));
  if (slowFrames >= 30 && render.getPixelRatio() > 0.79) {
    pixelCap = Math.max(0.78, render.getPixelRatio() * 0.8);
    slowFrames = 0;
    resize(g);
  }
}
const pt = new T.Vector3(),
  ray = new T.Raycaster(),
  plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
export function project(x, y, z) {
  pt.set(x, y, z).project(cam);
  return [
    ((pt.x + 1) * innerWidth) / 2,
    ((1 - pt.y) * innerHeight) / 2,
    pt.z < 1 && pt.z > -1,
  ];
}
export function floor(x, y) {
  ray.setFromCamera(
    { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 },
    cam,
  );
  return ray.ray.intersectPlane(plane, pt) ? [pt.x, pt.z] : null;
}
export function draw(g, t) {
  const { x, z, yaw, sites, fp, target } = g;
  bot.visible = !fp;
  held.visible = g.carry !== null;
  bot.position.set(x, 0, z);
  bot.rotation.y = yaw;
  head.rotation.z = Math.sin(t * 3) * 0.055;
  pet.position.set(g.px, 0, g.pz);
  pet.rotation.y = g.heading;
  vacuum.visible = g.riding;
  brush.rotation.y = g.travel * 5;
  const phase = (g.travel * 2 * Math.PI) / 0.68;
  const walk = g.riding ? 0 : Math.min(1, g.pace / 1.4, g.travel / 0.17);
  const sway = walk * Math.sin(phase);
  const height = g.riding ? 0.259 : 0;
  bird.position.y = height + 0.032 * sway * sway;
  bird.rotation.z = g.riding ? 0.04 * g.pace * g.bank : 0.118 * sway;
  bird.rotation.x = g.riding ? 0.09 : 0;
  for (let i = 0; i < 2; i++) {
    const side = i * 2 - 1;
    const lift = Math.max(0, side * sway);
    const stride = (walk * side * Math.asin(Math.cos(phase)) * 0.34) / Math.PI;
    feet[i].position.set(
      side * 0.155,
      height + 0.077 + 0.095 * lift,
      0.1 - stride,
    );
    feet[i].rotation.x = -0.27 * lift;
    wings[i].rotation.z =
      side *
      (g.riding ? 1.25 + 0.12 * Math.sin(5 * g.clock) : 0.45 + 0.14 * lift);
    wings[i].rotation.x = -2 * stride;
  }
  eyes.position.set(x, 1.64, z);
  eyes.rotation.order = "YXZ";
  eyes.rotation.y = yaw + Math.PI;
  eyes.rotation.x = -0.21;
  arm.position.y = Math.sin(t * 4) * 0.004;
  cam = fp ? eyes : top;
  ceiling.visible = fp;
  surf.position.x = Math.sin(t * 0.62) * 0.3;
  cargo.visible = !!g.carry;
  arm.scale.x = cam.aspect < 0.8 ? 0.64 : 1;
  cargo.scale.setScalar(cam.aspect < 0.8 ? 0.4 : 0.55);
  let aim = sites[target];
  ring.position.set(aim.ax, 0.032, aim.az);
  ring.scale.setScalar(1 + Math.sin(t * 5) * 0.07);
  route.forEach((q, i) => {
    let k = (i + ((t * 2) % 1)) / 11;
    q.position.set(x + (aim.ax - x) * k, 0.055, z + (aim.az - z) * k);
    q.visible = g.guide;
  });
  ring.visible = g.guide;
  sites.forEach((p, i) => {
    bottles[i].visible = !!p.job;
    bottles[i].position.y = 2.04 + Math.sin(t * 4) * 0.065;
    spins[i].visible = p.job?.wait > 0;
    spins[i].rotation.y = t * 5;
  });
  render.render(scene, cam);
}
