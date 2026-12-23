import { bench } from "./bench.js";
import { exercise, move, phase, toggle, point, offset } from "./motion.js";
export function openLesson(tr, back, note, touch, plate) {
  const el = document.getElementById("lesson");
  el.hidden = false;
  el.innerHTML =
    '<header><button id="exitLab">‹ ' +
    tr("Menu", "菜单") +
    "</button><div><small>" +
    tr("ROBOTIC SYNTHESIS · SIMULATION", "机器人合成 · 模拟训练") +
    '</small><b id="objective"></b></div><button id="resetLab">↻</button></header><div id="field"></div><button id="mini"></button><div id="readout"></div><div id="assist"></div><section id="deck"><div id="arrows"></div><div id="middle"><button id="align"></button><button id="grip"></button></div><div id="lift"></div></section>';
  const $ = (id) => el.querySelector("#" + id);
  $("mini").innerHTML =
    '<span id="nextCamera"></span><span id="cameraTip">' +
    (touch
      ? tr("Tap to switch cameras", "轻点切换视角")
      : tr(
          "Press <kbd>V</kbd> to switch cameras",
          "按 <kbd>V</kbd> 切换视角",
        )) +
    "</span>";
  const tip = $("cameraTip");
  const tipTimer = setTimeout(() => (tip.hidden = true), 7500);
  $("resetLab").insertAdjacentHTML("beforebegin", '<button id="rig"></button>');
  $("readout").insertAdjacentHTML(
    "afterend",
    '<button id="pose"></button><aside id="angles" hidden></aside>',
  );
  $("pose").insertAdjacentHTML("afterend", '<button id="toPlate"></button>');
  $("toPlate").textContent = tr("96 wells · Train AI", "96 孔板 · 训练 AI");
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
    ["yaw", tr("Yaw", "偏航"), 90],
    ["pitch", tr("Pitch", "俯仰"), 30],
    ["roll", tr("Roll", "横滚"), 30],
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
    tr("Level wrist", "手腕回正") +
    "</button>";
  function rot(key, v) {
    if (s.action || s.done || s.y < 1.52) {
      warn(tr("Raise to 76 mm to rotate", "升至 76 mm 后再旋转"));
      return;
    }
    s[key] = v;
  }
  axes.forEach(([key]) => ($(key).oninput = () => rot(key, +$(key).value)));
  $("angles").insertAdjacentHTML(
    "afterbegin",
    "<small>" +
      tr("6 DOF = XYZ travel + 3 angles", "六自由度 = 三轴移动 + 三轴旋转") +
      "</small>",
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
  $("resetLab").title = tr("Restart", "重新开始");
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
      warn(tr("Raise the vial first", "请先抬起样品瓶"));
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
    else warn(tr("Check position and height", "请检查位置和高度"));
  }
  $("align").onclick = align;
  $("grip").onclick = grip;
  for (const [k, title] of [
    ["W", "↑"],
    ["A", "←"],
    ["S", "↓"],
    ["D", "→"],
    ["R", tr("▲ Up", "▲ 上升")],
    ["F", tr("▼ Down", "▼ 下降")],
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
    e.preventDefault();
    wheel = Math.max(-0.6, Math.min(0.6, wheel - Math.sign(e.deltaY) * 0.185));
  });
  listen(window, "blur", () => {
    keys.clear();
    wheel = 0;
  });
  listen(window, "resize", () => rig.resize());
  const messages = {
    align: tr("Align over the target", "对准目标圆环"),
    level: tr("Level the wrist", "手腕回正"),
    lower: tr("Lower the gripper", "下降夹爪"),
    grip: tr("Close around the vial", "夹住样品瓶"),
    closing: tr("Closing jaws…", "正在夹紧…"),
    lift: tr("Lift clear of the holder", "向上提起，离开瓶座"),
    release: tr("Release onto the mixer", "松开夹爪，将瓶放到混匀器上"),
    opening: tr("Releasing…", "正在松开…"),
    retract: tr("Lift clear of the mixer", "抬起夹爪，离开混匀器"),
    mix: tr("Mixing…", "正在混匀…"),
    done: tr("Transfer complete!", "转移成功！"),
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
      tr("Height ", "高度 ") +
      mm(s.y) +
      " mm   ·   " +
      tr("Gap ", "开口 ") +
      mm(s.gap) +
      " mm";
    write("readout", info);
    write("objective", (s.advanced ? "02" : "01") + " · " + messages[p]);
    let hint = "";
    if (p === "align") {
      let a = (x - s.x) * dir,
        b = (z - s.z) * dir;
      hint =
        tr("Move ", "移动 ") +
        (Math.abs(a) > 0.09
          ? (a > 0 ? "→ " : "← ") + mm(Math.abs(a)) + " mm  "
          : "") +
        (Math.abs(b) > 0.09
          ? (b > 0 ? "↓ " : "↑ ") + mm(Math.abs(b)) + " mm"
          : "");
    } else if (p === "lift" || p === "retract")
      hint = tr("Hold Up to reach 76 mm", "按住上升至 76 mm");
    else if (p === "lower")
      hint = tr("Hold Down to reach 38 mm", "按住下降至 38 mm");
    else if (p === "done")
      hint = s.advanced
        ? tr(
            "Three axes set position. Three angles set orientation.",
            "三轴决定位置，三个角度决定姿态。",
          )
        : tr(
            "Clear the holder before moving sideways.",
            "先抬起再平移，避免撞到瓶座。",
          );
    else if (p === "grip" || p === "release")
      hint =
        tr("Aligned · ", "已对准 · ") +
        (touch
          ? tr("Tap the yellow button", "点击黄色按钮")
          : tr("Press Space", "按空格"));
    else hint = tr("Vial transfer", "样品瓶转移");
    if (p === "level")
      hint = tr("Press Align to level the vial", "点自动对准，让样品瓶直立");
    if ((dx || dz) && s.y < 1.52)
      hint = tr("Raise to 76 mm before moving", "升至 76 mm 后再平移");
    if (t < until) hint = feedback;
    write("assist", hint);
    const cams = s.human
      ? tr(["Bench", "Eye view", "Wrist cam"], ["全景", "第一视角", "腕部相机"])
      : tr(["Bench", "Wrist cam"], ["全景", "腕部相机"]);
    write(
      "nextCamera",
      cams[(s.view + 1) % cams.length] + (touch || !tip.hidden ? "" : " · V"),
    );
    write(
      "rig",
      s.human ? tr("Humanoid ⇄", "人形 ⇄") : tr("Gantry ⇄", "龙门 ⇄"),
    );
    $("pose").hidden = !s.human;
    write(
      "pose",
      $("angles").hidden
        ? tr("6 DOF · Wrist", "六自由度 · 手腕")
        : tr("Close ×", "关闭 ×"),
    );
    for (let [key] of axes) {
      $(key).value = s[key];
      write(key + "Out", s[key] + "°");
    }
    write(
      "align",
      s.done
        ? tr("Retry", "重试")
        : tr("Align", "自动对准") + (touch ? "" : " · G"),
    );
    write(
      "grip",
      p === "done"
        ? s.advanced
          ? tr("Again", "再来一次")
          : tr("Next", "下一关")
        : (s.hold ? tr("Open", "松开") : tr("Grip", "夹取")) +
            (touch ? "" : " · Space"),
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
