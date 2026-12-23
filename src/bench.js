import * as T from "three";
import {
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
  renderer,
} from "./room.js";
import { point, offset } from "./motion.js";
import { humanoid, labInterior } from "./human.js";
export function bench(s, field, mini) {
  const r = renderer(),
    scene = new T.Scene(),
    wide = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 55);
  scene.background = new T.Color(0xa2d6df);
  wide.position.set(0, 8, 12);
  wide.lookAt(0, 1.24, 0);
  if (s.human) {
    wide.position.set(-3.4, 6.5, 17);
    wide.lookAt(0, 1.93, -0.55);
  }
  wide.near = s.human ? 14 : 9.5;
  if (s.human) {
    wide.position.set(-1.24, 6.69, 17);
    wide.lookAt(0, 2.38, -0.55);
  }
  labInterior(scene);
  const robot = s.human ? humanoid(scene) : null;
  const sun = new T.DirectionalLight(0xfff4dd, 2.36);
  sun.position.set(4, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.0005;
  scene.add(sun, new T.HemisphereLight(0xf6faff, 0xa1c4df, 1.8));
  const fixed = group(scene);
  box(fixed, 0x2b2a2f, 0, -0.24, 0, 7.15, 0.41, 4.86, 0.065);
  box(fixed, 0x9d4e23, 0, -1.92, 0, 6.87, 3, 4.64);
  for (let n = -1; n <= 1; n++)
    for (let j = 0; j < 3; j++) {
      box(
        fixed,
        0xa94f25,
        n * 2.23,
        -0.93 - j * 0.92,
        2.33,
        2.19,
        0.883,
        0.11,
        0.03,
      );
      box(
        fixed,
        steel,
        n * 2.23,
        -0.74 - j * 0.92,
        2.44,
        0.82,
        0.064,
        0.09,
        0.02,
      );
    }
  box(fixed, steel, 0, -0.12, 0, 6.6, 0.25, 4.6, 0.08);
  for (let k = -6; k <= 6; k++)
    box(fixed, 0x93aebb, k * 0.5, 0.008, 0, 0.012, 0.008, 4.35);
  for (let k = -4; k <= 4; k++)
    box(fixed, 0x93aebb, 0, 0.008, k * 0.5, 6.3, 0.008, 0.012);
  if (!s.human)
    for (let j of [-1, 1]) {
      box(fixed, ink, j * 3.08, 0.12, 0, 0.23, 0.25, 4.72, 0.04);
      box(fixed, steel, j * 3.08, 0.26, 0, 0.13, 0.07, 4.44);
      for (let n = -4; n <= 4; n++)
        cyl(fixed, ink, j * 3.08, 0.31, n * 0.49, 0.036, 0.04);
      box(fixed, 0x365f78, j * 5, 0.35, 0, 3, 0.78, 5, 0.06);
      for (let t = -3; t < 4; t++) {
        let x = j * 4.06,
          z = t * 0.63;
        cyl(fixed, white, x, 1.14, z, 0.22, 0.8);
        cyl(fixed, t % 2 ? blue : orange, x, 1.61, z, 0.16, 0.14);
        cyl(fixed, 0x87bada, x, 1.12, z, 0.224, 0.25);
      }
    }
  for (let j = 0; j < 2; j++) {
    const [x, z] = j ? s.dst : s.src,
      c = j ? orange : blue;
    cyl(fixed, ink, x, 0.05, z, 0.81, 0.09);
    cyl(fixed, c, x, 0.106, z, 0.745, 0.06);
    cyl(fixed, white, x, 0.147, z, 0.63, 0.025);
    cyl(fixed, 0x305072, x, 0.166, z, 0.39, 0.02);
    for (let i = -1; i <= 1; i++)
      box(fixed, c, x + i * 0.21, 0.04, z + 0.92, 0.155, 0.06, 0.055);
  }
  for (let i = -12; i <= 12; i++)
    box(
      fixed,
      i % 2 ? gold : ink,
      i * 0.24,
      0.027,
      2.17,
      0.22,
      0.039,
      0.13,
    ).rotation.y = 0.16;
  batch(fixed);
  const frame = group(scene),
    slide = group(scene),
    tool = group(scene),
    moving = group(tool),
    jaws = [];
  for (let j of [-1, 1]) {
    box(frame, blue, j * 3.08, 0.43, 0, 0.41, 0.31, 0.69, 0.06);
    box(frame, steel, j * 3.08, 2.15, 0, 0.25, 3.55, 0.33, 0.035);
    box(frame, ink, j * 3.08, 2.22, 0.18, 0.095, 3.33, 0.05);
  }
  box(frame, ink, 0, 3.88, 0, 6.5, 0.37, 0.49, 0.04);
  box(frame, steel, 0, 3.91, 0.25, 6.4, 0.17, 0.04);
  box(slide, white, 0, 3.88, 0, 0.91, 0.72, 0.86, 0.085);
  box(slide, blue, 0, 3.89, 0.43, 0.69, 0.54, 0.045);
  box(slide, cyan, 0, 3.9, 0.46, 0.34, 0.08, 0.045);
  frame.visible = slide.visible = !s.human;
  if (!s.human)
    for (let j of [-1, 1]) cyl(moving, steel, j * 0.215, 2.09, 0, 0.076, 2.69);
  box(moving, white, 0, 0.94, 0, 1.52, 0.49, 0.68, 0.09);
  box(moving, ink, 0, 0.79, 0, 1.58, 0.22, 0.72, 0.05);
  box(moving, orange, 0, 1.04, 0.345, 1.12, 0.115, 0.028);
  box(moving, ink, 0, 0.93, 0.38, 0.32, 0.29, 0.125, 0.035);
  cyl(moving, blue, 0, 0.93, 0.465, 0.094, 0.079).rotation.x = Math.PI / 2;
  for (let j of [-1, 1]) {
    const jaw = group(tool);
    jaws.push(jaw);
    box(jaw, ink, 0, 0.31, 0, 0.16, 0.84, 0.27, 0.035);
    box(jaw, white, 0, 0.4, 0, 0.19, 0.48, 0.31, 0.028);
    box(jaw, orange, -j * 0.042, 0.008, 0, 0.172, 0.36, 0.31, 0.028);
    box(jaw, 0x344860, -j * 0.12, 0, 0, 0.042, 0.32, 0.32, 0.01);
  }
  const vial = group(scene);
  cyl(vial, 0xb6f4f7, 0, 0.397, 0, 0.3, 0.79);
  cyl(vial, 0x12bcd9, 0, 0.24, 0, 0.303, 0.424);
  cyl(vial, white, 0, 0.827, 0, 0.3, 0.086, 0.22);
  cyl(vial, 0x164fbe, 0, 0.95, 0, 0.276, 0.17);
  for (let j = 0; j < 16; j++)
    box(
      vial,
      blue,
      Math.sin((j * Math.PI) / 8) * 0.277,
      0.95,
      Math.cos((j * Math.PI) / 8) * 0.277,
      0.03,
      0.138,
      0.03,
    );
  for (let j = 0; j < 4; j++)
    box(
      vial,
      ink,
      0,
      0.34 + j * 0.1,
      0.302,
      j % 2 ? 0.086 : 0.15,
      0.018,
      0.014,
    );
  batch(vial);
  const wrist = new T.PerspectiveCamera(67, 1, 0.025, 20);
  tool.add(wrist);
  wrist.position.set(0, 1.64, 0);
  wrist.rotation.x = -Math.PI / 2;
  for (let o of [moving, frame, slide]) o.traverse((m) => m.layers.set(1));
  wide.layers.enable(1);
  wide.layers.enable(2);
  robot?.eye.layers.enable(1);
  sun.shadow.camera.layers.enableAll();
  const makeRing = (rad, c) => {
    let b = mesh(
      scene,
      shape("lr" + rad, () => new T.RingGeometry(rad - 0.04, rad, 60)),
      c,
      0,
      0.195,
      0,
    );
    b.rotation.x = -Math.PI / 2;
    b.castShadow = false;
    return b;
  };
  const goal = makeRing(0.61, gold),
    pointer = makeRing(0.445, cyan);
  let a, b, H;
  function resize() {
    H = innerHeight;
    r.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(1350000 / (innerWidth * H))),
    );
    r.setSize(innerWidth, H, false);
    a = field.getBoundingClientRect();
    b = mini.getBoundingClientRect();
  }
  function view(cam, v) {
    const aspect = v.width / v.height;
    if (cam === wide) {
      let h = s.human
        ? Math.max(8, 8.84 / aspect)
        : Math.max(5.96, 7.18 / aspect);
      Object.assign(cam, {
        left: (-h * aspect) / 2,
        right: (h * aspect) / 2,
        top: h / 2,
        bottom: -h / 2,
      });
    } else {
      cam.aspect = aspect;
      cam.fov =
        cam === robot?.eye ? (aspect < 1 ? 86 : 58) : aspect < 1 ? 86 : 67;
    }
    cam.updateProjectionMatrix();
    r.setViewport(v.x, H - v.bottom, v.width, v.height);
    r.setScissor(v.x, H - v.bottom, v.width, v.height);
    r.render(scene, cam);
  }
  function draw() {
    frame.position.z = s.z;
    slide.position.set(s.x, 0, s.z);
    tool.position.set(s.x, s.y, s.z);
    tool.rotation.set(
      (s.pitch * Math.PI) / 180,
      (s.yaw * Math.PI) / 180,
      (s.roll * Math.PI) / 180,
      "YXZ",
    );
    robot?.pose(s, tool);
    jaws.forEach((m, i) => (m.position.x = (i ? 1 : -1) * (s.gap / 2 + 0.141)));
    const [x, z] = s.done ? s.dst : s.hold ? [s.x, s.z] : s.src;
    if (s.hold) {
      vial.quaternion.copy(tool.quaternion);
      vial.position
        .set(0, -0.58, 0)
        .applyQuaternion(vial.quaternion)
        .add(tool.position);
    } else vial.position.set(x, 0.18, z);
    if (s.done) vial.rotation.y = Math.min(s.spin, 2) * 7;
    const [tx, tz] = point(s);
    goal.position.set(tx, 0.188, tz);
    pointer.position.set(s.x, 0.204, s.z);
    goal.visible = !s.done;
    pointer.visible = !s.done && offset(s) > 0.125;
    r.setScissorTest(true);
    const cams = robot ? [wide, robot.eye, wrist] : [wide, wrist];
    view(cams[s.view], a);
    view(cams[(s.view + 1) % cams.length], b);
    r.setScissorTest(false);
    r.setViewport(0, 0, innerWidth, H);
  }
  resize();
  return {
    resize,
    draw,
    dispose() {
      sun.shadow.dispose();
      scene.traverse((m) => {
        if (m.userData.batch) m.geometry.dispose();
      });
    },
  };
}
