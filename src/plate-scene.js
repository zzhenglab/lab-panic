import * as T from "three";
import {
  box,
  cyl,
  ball,
  group,
  batch,
  white,
  steel,
  ink,
  blue,
  cyan,
  orange,
  renderer,
} from "./room.js";
import { labInterior, humanoid } from "./human.js";
import { clamp } from "./play.js";

const colors = [0x00adff, 0xff4081, 0xffb300];
const smooth = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
export function plateScene(field) {
  const r = renderer(),
    scene = new T.Scene(),
    wide = new T.OrthographicCamera(-5, 5, 4, -4, 13.95, 48),
    close = wide.clone();
  scene.background = new T.Color(0xbacdd4);
  labInterior(scene, true);
  const bot = humanoid(scene);
  const sun = new T.DirectionalLight(0xfff4dd, 2.25);
  sun.position.set(4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.0005;
  sun.shadow.camera.layers.enableAll();
  scene.add(sun, new T.HemisphereLight(0xf6faff, 0xb9c8df, 1.95));
  wide.layers.enableAll();
  close.layers.enable(1);
  bot.eye.layers.enable(1);
  wide.position.set(-2, 10.8, 15);
  wide.lookAt(0, 2.42, 0);
  close.position.set(0.28, 12.5, 5.2);
  close.lookAt(1.86, 0.75, 0);
  close.near = 8;
  const table = group(scene);
  box(table, 0x9a542d, 0, -1.89, 0, 8.7, 3.2, 4.64, 0.06);
  for (let x = -3; x <= 3; x += 2) {
    box(table, 0x864021, x, -1.69, 2.34, 1.96, 2.61, 0.083);
    box(table, steel, x, -0.72, 2.43, 0.76, 0.07, 0.09);
  }
  box(table, 0x19283a, 0, -0.15, 0, 9, 0.34, 5, 0.08);
  for (const sign of [-1, 1]) {
    const x = sign * 1.86;
    box(table, steel, x, 0.085, 0, 3.32, 0.12, 2.92, 0.06);
    box(table, ink, x, 0.15, 0, 2.98, 0.045, 2.13, 0.02);
    for (const j of [-1, 1]) {
      box(
        table,
        sign < 0 ? blue : cyan,
        x + j * 1.49,
        0.195,
        0,
        0.052,
        0.07,
        2.11,
      );
      box(table, ink, x + j * 1.48, 0.153, 1.23, 0.16, 0.024, 0.12);
    }
    for (let k = 0; k < 12; k++)
      box(
        table,
        sign < 0 ? blue : cyan,
        x + (k - 5.5) * 0.218,
        0.15,
        1.26,
        0.143,
        0.035,
        0.085,
      );
  }
  const rail = group(scene);
  for (const x of [0.31, 4.1]) {
    box(rail, white, x, 1.67, -1.83, 0.28, 3.26, 0.49, 0.055);
    box(rail, steel, x, 1.61, -1.568, 0.15, 3, 0.03);
  }
  box(rail, ink, 2.23, 3.24, -1.82, 4.25, 0.56, 0.54, 0.06);
  box(rail, steel, 2.23, 3.24, -1.532, 4.14, 0.17, 0.041);
  box(rail, cyan, 2.23, 3.03, -1.521, 4, 0.042, 0.04);
  batch(rail);
  rail.traverse((m) => m.layers.set(3));
  close.layers.enable(3);
  batch(table);
  const tool = group(scene);
  tool.layers.set(1);
  box(tool, white, 0, 1.02, 0, 0.68, 0.41, 2.63, 0.08);
  box(tool, ink, 0, 0.81, 0, 0.7, 0.15, 2.56, 0.03);
  box(tool, orange, 0, 1, 1.32, 0.52, 0.12, 0.03);
  const jaws = [-1, 1].map((j) => {
    const jaw = group(tool);
    box(jaw, steel, 0, 0.46, 0, 0.47, 0.84, 0.13, 0.023);
    box(jaw, ink, 0, 0.09, 0, 0.62, 0.33, 0.14, 0.026);
    box(jaw, orange, 0, 0.05, -j * 0.08, 0.6, 0.2, 0.04);
    batch(jaw);
    return jaw;
  });
  tool.traverse((m) => m.layers.set(1));
  const plate = group(scene),
    tray = group(plate);
  box(tray, white, 0, 0.125, 0, 2.85, 0.25, 1.94, 0.045);
  box(tray, blue, 0, 0.08, 0.973, 2.73, 0.09, 0.014);
  box(tray, orange, -1.36, 0.255, -0.882, 0.07, 0.02, 0.1);
  const fills = [];
  for (let i = 0; i < 12; i++) {
    let f = group(plate);
    fills.push(f);
    for (let j = 0; j < 8; j++) {
      const x = (i - 5.5) * 0.218,
        z = (j - 3.5) * 0.218;
      cyl(tray, steel, x, 0.254, z, 0.103, 0.023);
      cyl(tray, 0x283e5e, x, 0.268, z, 0.086, 0.016);
      cyl(f, white, x, 0.28, z, 0.084, 0.012);
    }
    batch(f);
  }
  batch(tray);
  const head = group(scene),
    needle = group(head),
    drops = group(head);
  box(head, blue, 0, 3.26, -1.46, 0.47, 0.72, 0.46, 0.065);
  box(head, white, 0, 3.2, -0.32, 0.42, 0.36, 2.62, 0.06);
  box(head, ink, 0, 2.76, -0.24, 0.27, 0.69, 0.25);
  box(needle, white, 0, 1.58, 0, 0.41, 1.05, 2.06, 0.07);
  box(needle, ink, 0, 1.08, 0, 0.44, 0.16, 2.1, 0.03);
  box(needle, blue, 0, 1.7, 1.04, 0.34, 0.42, 0.03);
  box(needle, cyan, 0, 1.79, 1.07, 0.19, 0.08, 0.025);
  for (let j = 0; j < 8; j++) {
    const z = (j - 3.5) * 0.218;
    cyl(needle, steel, 0, 0.92, z, 0.063, 0.26);
    cyl(needle, 0xa3d9ef, 0, 0.63, z, 0.025, 0.35, 0.065);
    ball(drops, white, 0, 0, z, 0.059, 0.079, 0.059);
  }
  batch(needle);
  batch(drops);
  const paint = colors.map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.2,
        emissive: color,
        emissiveIntensity: 0.24,
      }),
  );
  let v;
  function resize() {
    const h = innerHeight;
    r.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(1350000 / (innerWidth * h))),
    );
    r.setSize(innerWidth, h, false);
    v = field.getBoundingClientRect();
    const aspect = v.width / v.height;
    for (const cam of [wide, close]) {
      const size =
        cam === wide
          ? Math.max(8.85, 10.2 / aspect)
          : Math.max(3.65, 4.62 / aspect);
      Object.assign(cam, {
        top: size / 2,
        bottom: -size / 2,
        left: (-size * aspect) / 2,
        right: (size * aspect) / 2,
      });
      cam.updateProjectionMatrix();
    }
    bot.eye.aspect = aspect;
    bot.eye.fov = aspect < 1 ? 88 : 64;
    bot.eye.updateProjectionMatrix();
  }
  function draw(s) {
    const t = s.load;
    const lift = smooth((t - 0.19) / 0.15) - smooth((t - 0.61) / 0.14);
    const carry = smooth((t - 0.34) / 0.27),
      retract = smooth((t - 0.8) / 0.12);
    const x = -1.86 + 3.72 * carry;
    plate.position.set(x, 0.178 + lift * 0.84, 0);
    const y = 0.315 + lift * 0.84 + 1.34 * (1 - smooth(t / 0.15) + retract);
    const tx = x - 3.26 * smooth((t - 0.907) / 0.093);
    tool.position.set(tx, y, 0);
    const spread =
      1.07 +
      0.167 * (1 - smooth((t - 0.15) / 0.04) + smooth((t - 0.75) / 0.05));
    jaws[0].position.z = -spread;
    jaws[1].position.z = spread;
    bot.pose({ x: tx, y, z: 0 }, tool);
    if (t > 0.907)
      bot.eye.lookAt(
        tx * 0.71 + (1.86 - tx * 0.71) * smooth((t - 0.907) / 0.093),
        0.65,
        0,
      );
    const cx = 1.86 + (s.col - 5.5) * 0.218;
    const mix = smooth(s.stroke / 0.32);
    head.position.x =
      s.stage === "done" || s.stage === "report"
        ? s.park + (4.03 - s.park) * smooth(s.rest)
        : s.park + (cx - s.park) * mix;
    needle.position.y =
      0.96 *
      (1 - smooth((s.stroke - 0.29) / 0.23) + smooth((s.stroke - 0.7) / 0.3));
    drops.visible = s.stroke > 0.53 && s.stroke < 0.72;
    drops.position.y = 0.442 - 0.157 * smooth((s.stroke - 0.53) / 0.19);
    drops.children[0].material = paint[s.action];
    for (let i = 0; i < 12; i++) {
      const f = fills[i];
      f.visible = i < s.filled.length;
      if (f.visible) f.children[0].material = paint[s.filled[i]];
    }
    r.setScissorTest(true);
    r.setViewport(v.x, innerHeight - v.bottom, v.width, v.height);
    r.setScissor(v.x, innerHeight - v.bottom, v.width, v.height);
    r.render(scene, [wide, bot.eye, close][s.view]);
    r.setScissorTest(false);
    r.setViewport(0, 0, innerWidth, innerHeight);
  }
  resize();
  return {
    resize,
    draw,
    dispose() {
      sun.shadow.dispose();
      paint.forEach((m) => m.dispose());
      scene.traverse((m) => {
        if (m.userData.batch) m.geometry.dispose();
      });
    },
  };
}
