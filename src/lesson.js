import { bench } from "./bench.js";
import { exercise, move, phase, toggle, point, offset } from "./motion.js";
export function openLesson(back, note, touch, plate) {
  const el = document.getElementById("lesson");
  el.hidden = false;
  el.innerHTML =
    '<header><button id="exitLab">‹ ' +
    "Menu" +
    "</button><div><small>" +
    "ROBOTIC SYNTHESIS · SIMULATION" +
    '</small><b id="objective"></b></div><button id="resetLab">↻</button></header><div id="field"></div><button id="mini"></button><div id="readout"></div><div id="assist"></div><section id="deck"><div id="arrows"></div><div id="middle"><button id="align"></button><button id="grip"></button></div><div id="lift"></div></section>';
  const $ = (id) => el.querySelector("#" + id);
  $("mini").innerHTML =
    '<span id="nextCamera"></span><span id="cameraTip">' +
    (touch ? "Tap to switch cameras" : "Press <kbd>V</kbd> to switch cameras") +
    "</span>";
  const tip = $("cameraTip");
  const tipTimer = setTimeout(() => (tip.hidden = true), 7500);
  $("resetLab").insertAdjacentHTML("beforebegin", '<button id="rig"></button>');
  $("readout").insertAdjacentHTML(
    "afterend",
    '<button id="pose"></button><aside id="angles" hidden></aside>',
  );
  $("pose").insertAdjacentHTML("afterend", '<button id="toPlate"></button>');
  $("toPlate").textContent = "96 wells · Train AI";
  $("toPlate").onclick = () => exit(plate);
  const abort = new AbortController();
  const listen = (obj, event, fn) =>
    obj.addEventListener(event, fn, { signal: abort.signal, passive: false });
  let s = exercise(),
    rig = bench(s, $("field"), $("mini")),
    keys = new Set(),
    last = 0,
    raf,
    feedback = "",
    until = 0,
    wheel = 0;
  const axes = [
    ["yaw", "Yaw", 90],
    ["pitch", "Pitch", 30],
    ["roll", "Roll", 30],
  ];
  $("angles").innerHTML =
    axes
      .map(
        ([key, label, max]) =>
          "<label>" +
          label +
          ' <output id="' +
          key +
          'Out"></output><input aria-label="' +
          label +
          '" id="' +
          key +
          '" type="range" min="-' +
          max +
          '" max="' +
          max +
          '" value="0" step="5"></label>',
      )
      .join("") +
    '<button id="zero">' +
    "Level wrist" +
    "</button>";
  function rot(key, v) {
    if (s.action || s.done || s.y < 1.52) {
      warn("Raise to 76 mm to rotate");
      return;
    }
    s[key] = v;
  }
  axes.forEach(([key]) => ($(key).oninput = () => rot(key, +$(key).value)));
  $("angles").insertAdjacentHTML(
    "afterbegin",
    "<small>" + "6 DOF = XYZ travel + 3 angles" + "</small>",
  );
  $("zero").onclick = () => {
    s.yaw = s.pitch = s.roll = 0;
    $("angles").hidden = true;
  };
  $("pose").onclick = () => ($("angles").hidden = !$("angles").hidden);
  $("rig").onclick = () => {
    rig.dispose();
    s.human = !s.human;
    s.view = 0;
    s.yaw = s.pitch = s.roll = 0;
    $("angles").hidden = true;
    rig = bench(s, $("field"), $("mini"));
  };
  function reset(next = false) {
    const adv = next ? !s.advanced : s.advanced;
    rig.dispose();
    s = exercise(adv, s.human);
    rig = bench(s, $("field"), $("mini"));
    feedback = "";
    until = 0;
    keys.clear();
    wheel = 0;
    $("angles").hidden = true;
  }
  function exit(next = back) {
    cancelAnimationFrame(raf);
    clearTimeout(tipTimer);
    abort.abort();
    rig.dispose();
    el.hidden = true;
    el.replaceChildren();
    next();
  }
  $("exitLab").onclick = () => exit();
  $("resetLab").onclick = () => reset();
  $("resetLab").title = "Restart";
  function swap() {
    tip.hidden = true;
    s.view = (s.view + 1) % (s.human ? 3 : 2);
    keys.clear();
    note(580);
  }
  $("mini").onclick = swap;
  function warn(t) {
    feedback = t;
    until = performance.now() + 1100;
  }
  function align() {
    if (s.done) {
      reset();
      return;
    }
    if (s.y < 1.52 && offset(s) > 0.125) {
      warn("Raise the vial first");
      return;
    }
    s.pitch = s.roll = 0;
    s.path = true;
    $("angles").hidden = true;
  }
  function grip() {
    if (phase(s) === "done") {
      reset(true);
      return;
    }
    if (s.done || s.action) return;
    if (toggle(s)) note(s.hold ? 475 : 665, 2);
    else warn("Check position and height");
  }
  $("align").onclick = align;
  $("grip").onclick = grip;
  for (const [k, title] of [
    ["W", "↑"],
    ["A", "←"],
    ["S", "↓"],
    ["D", "→"],
    ["R", "▲ Up"],
    ["F", "▼ Down"],
  ]) {
    let b = document.createElement("button"),
      lift = "RF".includes(k);
    b.dataset.key = k;
    b.textContent = title + (!touch && lift ? " · " + k : "");
    $(lift ? "lift" : "arrows").append(b);
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      keys.add(k);
    };
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        () => keys.delete(k);
    b.oncontextmenu = (e) => e.preventDefault();
  }
  const map = {
    KeyW: "W",
    ArrowUp: "W",
    KeyA: "A",
    ArrowLeft: "A",
    KeyD: "D",
    ArrowRight: "D",
    KeyS: "S",
    ArrowDown: "S",
    KeyR: "R",
    KeyF: "F",
  };
  listen(window, "keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.code;
    if (k === "Escape") {
      exit();
      return;
    }
    if (e.target.type === "range" && k.startsWith("Arrow")) return;
    if (map[k]) {
      e.preventDefault();
      keys.add(map[k]);
      return;
    }
    if (["Space", "KeyV", "KeyG"].includes(k)) {
      e.preventDefault();
      if (!e.repeat) ({ Space: grip, KeyV: swap, KeyG: align })[k]();
    }
  });
  listen(window, "keyup", (e) => keys.delete(map[e.code]));
  listen(window, "wheel", (e) => {
    if (e.ctrlKey || $("angles").contains(e.target)) return;
    e.preventDefault();
    wheel = Math.max(-0.6, Math.min(0.6, wheel - Math.sign(e.deltaY) * 0.185));
  });
  function release() {
    keys.clear();
    wheel = 0;
  }
  listen(window, "blur", release);
  listen(document, "visibilitychange", release);
  listen(window, "orientationchange", release);
  listen(window, "resize", () => rig.resize());
  const messages = {
    align: "Align over the target",
    level: "Level the wrist",
    lower: "Lower the gripper",
    grip: "Close around the vial",
    closing: "Closing jaws…",
    lift: "Lift clear of the holder",
    release: "Release onto the mixer",
    opening: "Releasing…",
    retract: "Lift clear of the mixer",
    mix: "Mixing…",
    done: "Transfer complete!",
  };
  const write = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  };
  const pressed = (k) => (keys.has(k) ? 1 : 0);
  function loop(t) {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    let dh = pressed("R") - pressed("F");
    if (wheel) {
      let part = Math.sign(wheel) * Math.min(Math.abs(wheel), dt * 1.36);
      wheel -= part;
      if (dt) dh += part / (dt * 1.36);
    }
    const before = phase(s),
      dx = pressed("D") - pressed("A"),
      dz = pressed("S") - pressed("W");
    const dir = s.human && s.view === 1 ? -1 : 1;
    move(s, dt, dx * dir, dz * dir, dh);
    const p = phase(s);
    if (before !== p && p === "done") note(550, 4);
    if (before !== p && ["release", "grip", "lower"].includes(p)) note(795);
    let [x, z] = point(s),
      mm = (v) => Math.round(v * 50);
    const info =
      "Height " + mm(s.y) + " mm   ·   " + "Gap " + mm(s.gap) + " mm";
    write("readout", info);
    write("objective", (s.advanced ? "02" : "01") + " · " + messages[p]);
    let hint = "";
    if (p === "align") {
      let a = (x - s.x) * dir,
        b = (z - s.z) * dir;
      hint =
        "Move " +
        (Math.abs(a) > 0.09
          ? (a > 0 ? "→ " : "← ") + mm(Math.abs(a)) + " mm  "
          : "") +
        (Math.abs(b) > 0.09
          ? (b > 0 ? "↓ " : "↑ ") + mm(Math.abs(b)) + " mm"
          : "");
    } else if (p === "lift" || p === "retract") hint = "Hold Up to reach 76 mm";
    else if (p === "lower") hint = "Hold Down to reach 38 mm";
    else if (p === "done")
      hint = s.advanced
        ? "Three axes set position. Three angles set orientation."
        : "Clear the holder before moving sideways.";
    else if (p === "grip" || p === "release")
      hint = "Aligned · " + (touch ? "Tap the yellow button" : "Press Space");
    else hint = "Vial transfer";
    if (p === "level") hint = "Press Align to level the vial";
    if ((dx || dz) && s.y < 1.52) hint = "Raise to 76 mm before moving";
    if (t < until && !keys.size && !s.action && !s.path) hint = feedback;
    write("assist", hint);
    const cams = s.human
      ? ["Bench", "Eye view", "Wrist cam"]
      : ["Bench", "Wrist cam"];
    write(
      "nextCamera",
      cams[(s.view + 1) % cams.length] + (touch || !tip.hidden ? "" : " · V"),
    );
    write("rig", s.human ? "Humanoid ⇄" : "Gantry ⇄");
    $("pose").hidden = !s.human;
    write("pose", $("angles").hidden ? "6 DOF · Wrist" : "Close ×");
    for (let [key] of axes) {
      $(key).value = s[key];
      write(key + "Out", s[key] + "°");
    }
    write("align", s.done ? "Retry" : "Align" + (touch ? "" : " · G"));
    write(
      "grip",
      p === "done"
        ? s.advanced
          ? "Again"
          : "Next"
        : (s.hold ? "Open" : "Grip") + (touch ? "" : " · Space"),
    );
    $("grip").classList.toggle("lit", ["grip", "release", "done"].includes(p));
    for (const b of el.querySelectorAll("[data-key]"))
      b.classList.toggle(
        "lit",
        keys.has(b.dataset.key) ||
          b.dataset.key ===
            (p === "lower" ? "F" : p === "lift" || p === "retract" ? "R" : ""),
      );
    $("align").classList.toggle("lit", p === "align" || p === "level");
    rig.draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  return { exit };
}
