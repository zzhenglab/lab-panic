import { learner } from "./reward.js";
import { plateScene } from "./plate-scene.js";

export function openPlate(tr, back, note, touch, vials) {
  const el = document.getElementById("lesson");
  el.hidden = false;
  const $ = (id) => el.querySelector("#" + id);
  el.innerHTML = `<div id="plateLab">
  <header><button id="vials">‹ ${tr("Vials", "样品瓶")}</button>
  <div><small>${tr("REINFORCEMENT LEARNING", "强化学习")}</small><b id="plateTitle"></b></div>
  <button id="cam96"></button><button id="clear96" aria-label="${tr("Restart", "重新开始")}">↻</button></header>
  <div id="plateField"><div id="memory96"></div></div>
  <div id="platePanel">
    <div id="plateTrack"><b id="plateCount"></b><div id="strips"></div><b id="plateScore"></b></div>
    <div id="match96"></div><div id="explain96" aria-live="polite"></div>
    <div id="choices96">
    <button id="run96" class="lit"></button>
    <button id="yes96">✓ +1</button><button id="no96">✕ −1</button>
    <button id="auto96"></button>
    </div>
  </div></div>`;
  const scene = plateScene($("plateField"));
  const abort = new AbortController();
  const names = tr(["Blue", "Pink", "Gold"], ["蓝色", "粉色", "金色"]);
  const symbols = ["●", "▲", "◆"];
  const chip = (i) => '<span class="swatch c' + i + '">' + names[i] + "</span>";
  let brain,
    s,
    raf,
    last = 0,
    dirty = true;
  function fresh(test = false) {
    if (!test) brain = learner();
    s = {
      test,
      trainScore: test ? s.score : 0,
      seq: brain.sequence(),
      stage: "intro",
      view: s?.view || 0,
      load: 0,
      park: 4.03,
      stroke: 0,
      col: 0,
      action: 0,
      rest: 0,
      score: 0,
      auto: false,
      filled: [],
      results: [],
      timer: 0,
      graded: 0,
    };
    dirty = true;
    if (test) start();
    else update();
  }
  function change(stage) {
    s.stage = stage;
    s.timer = 0;
    dirty = true;
    update();
  }
  function start() {
    if (s.stage === "intro") {
      change("load");
      note(490);
    } else if (s.stage === "report") fresh(true);
    else if (s.stage === "done") fresh();
  }
  function column() {
    s.col = s.filled.length;
    s.action = brain.choose(s.seq[s.col]);
    s.stroke = 0;
    s.duration = s.test ? 0.49 : s.auto ? 0.59 : 0.86;
    change("drop");
  }
  function grade(value) {
    if (s.stage !== "review" || s.test) return;
    brain.teach(s.seq[s.col], s.action, value);
    s.graded = value;
    note(correctReward() === value ? 625 : 218);
    change("reward");
  }
  function correctReward() {
    return s.action === brain.task[s.seq[s.col]] ? 1 : -1;
  }
  function advance() {
    s.park = 1.86 + (s.col - 5.5) * 0.218;
    s.stroke = 0;
    if (s.filled.length === 12) {
      change(s.test ? "done" : "report");
      note(560, 3);
    } else column();
  }
  function auto() {
    if (s.test || !["drop", "review", "reward"].includes(s.stage)) return;
    s.auto = !s.auto;
    if (s.auto && s.stage === "review") grade(correctReward());
    else update();
  }
  function camera() {
    s.view = (s.view + 1) % 3;
    dirty = true;
    update();
  }
  function update() {
    const mode = s.stage;
    const summary = mode === "report" || mode === "done";
    const intro = ["intro", "load"].includes(mode);
    const review = mode === "review";
    const train = !s.test && !summary && !intro;
    $("plateTitle").textContent = s.test
      ? tr("96 wells · Test", "96 孔板 · 测试")
      : tr("96 wells · Train", "96 孔板 · 训练");
    $("cam96").textContent =
      (touch ? "" : "V · ") +
      tr(["Eye", "Plate", "Lab"], ["第一视角", "孔板", "全景"])[s.view];
    $("plateCount").textContent =
      tr("Column ", "第 ") + (s.col + 1) + tr(" / 12", " 列 / 12");
    $("plateScore").textContent =
      s.score * 8 + tr(" / 96 matched", " / 96 孔匹配");
    $("strips").innerHTML = s.seq
      .map(
        (cue, i) =>
          '<span class="' +
          (i < s.filled.length
            ? "c" + s.filled[i]
            : i === s.col
              ? "now96"
              : "") +
          '">' +
          (i < s.results.length ? (s.results[i] ? "✓" : "×") : symbols[cue]) +
          "</span>",
      )
      .join("");
    $("memory96").innerHTML =
      tr("Learned", "已学会") +
      brain.values
        .map((row, i) => {
          const best = Math.max(...row);
          const choice = row.indexOf(best);
          const known = best > 0 && row.lastIndexOf(best) === choice;
          return (
            '<span class="' +
            (known ? "c" + choice : "") +
            '" aria-label="' +
            symbols[i] +
            " " +
            (known ? names[choice] : "?") +
            '">' +
            symbols[i] +
            (known ? "" : "?") +
            "</span>"
          );
        })
        .join("");
    const cue = s.seq[s.col];
    const goal = brain.task[cue];
    let row =
      symbols[cue] +
      " " +
      tr("Target ", "目标 ") +
      chip(goal) +
      "　" +
      tr("Robot ", "机器人 ") +
      (mode === "drop" && s.stroke < 0.72 ? "…" : chip(s.action));
    let why = tr(
      "Match? Give +1. Mismatch? Give −1.",
      "颜色相同给 +1，不同给 −1。",
    );
    if (intro) {
      row =
        mode === "intro"
          ? tr("Humanoid + liquid handler", "人形机器人 + 自动移液工作站")
          : tr("Loading the plate…", "正在放置孔板…");
      why = tr(
        "Teach the robot which color goes with each shape.",
        "教机器人记住每种图形对应的颜色。",
      );
    } else if (summary) {
      row = s.test
        ? tr("Training ", "训练 ") +
          s.trainScore * 8 +
          " → " +
          tr("Test ", "测试 ") +
          s.score * 8 +
          " / 96"
        : tr("Training · ", "训练完成 · ") + s.score * 8 + " / 96";
      why = s.test
        ? s.score === 12
          ? tr(
              "Perfect! It remembered all three colors.",
              "全对！三种图形的颜色都记住了。",
            )
          : tr(
              "Try again. It learns from your rewards, even the mistakes.",
              "再试一次。打错分也会影响它的判断。",
            )
        : tr(
            "New order. Same shapes. No more hints.",
            "打乱顺序，看看机器人能不能独立完成。",
          );
    } else if (s.test)
      why = tr("Testing without feedback", "独立测试中，不再打分");
    else if (mode === "reward") {
      const good = correctReward() === s.graded;
      why =
        (s.graded > 0 ? "+1  " : "−1  ") +
        (good
          ? s.graded > 0
            ? tr("It will favor this color.", "下次会优先选这个颜色。")
            : tr("It will try a different color.", "下次会试试别的颜色。")
          : tr(
              "Careful! It trusts your score.",
              "给反了！它会按你的评分学习。",
            ));
    } else if (mode === "drop")
      why = s.auto
        ? tr("Auto is scoring each choice.", "正在自动评分。")
        : tr("Each choice fills eight wells.", "每次选择填满一列，共 8 个孔。");
    $("match96").innerHTML = row;
    $("explain96").textContent = why;
    $("run96").hidden = !(mode === "intro" || summary);
    $("run96").textContent =
      mode === "report"
        ? tr("Test on a new plate", "换板测试")
        : mode === "done"
          ? tr("Train again", "再练一次")
          : tr("Load plate", "放置孔板");
    $("yes96").hidden = $("no96").hidden = !train;
    $("yes96").disabled = $("no96").disabled = !review || s.auto;
    $("auto96").hidden = !train;
    $("auto96").textContent = s.auto
      ? tr("Manual", "手动评分")
      : tr("Auto-score", "自动评分");
  }
  function loop(t) {
    const dt = Math.min(0.08, (t - last) / 1000);
    last = t;
    s.timer += dt;
    if (s.stage === "load") {
      s.load = Math.min(1, s.timer / 3.15);
      dirty = true;
      if (s.load === 1) column();
    } else if (s.stage === "drop") {
      s.stroke = Math.min(1, s.timer / s.duration);
      dirty = true;
      if (s.stroke >= 0.72 && s.filled.length === s.col) {
        s.filled.push(s.action);
        const good = correctReward() === 1;
        s.results.push(good);
        if (good) s.score++;
        note(345 + 100 * s.action);
        update();
      }
      if (s.stroke === 1) {
        if (s.test) advance();
        else {
          change("review");
          if (s.auto) grade(correctReward());
        }
      }
    } else if (s.stage === "reward" && s.timer > (s.auto ? 0.32 : 0.78))
      advance();
    else if ((s.stage === "report" || s.stage === "done") && s.rest < 1) {
      s.rest = Math.min(1, s.timer * 2.5);
      dirty = true;
    }
    if (dirty) {
      scene.draw(s);
      dirty = false;
    }
    raf = requestAnimationFrame(loop);
  }
  function exit(next = back) {
    abort.abort();
    cancelAnimationFrame(raf);
    scene.dispose();
    el.hidden = true;
    el.replaceChildren();
    next();
  }
  $("vials").onclick = () => exit(vials);
  $("cam96").onclick = camera;
  $("clear96").onclick = () => fresh();
  $("run96").onclick = start;
  $("yes96").onclick = () => grade(1);
  $("no96").onclick = () => grade(-1);
  $("auto96").onclick = auto;
  window.addEventListener(
    "resize",
    () => {
      scene.resize();
      dirty = true;
    },
    { signal: abort.signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const fn = {
        KeyV: camera,
        Escape: () => exit(),
        Digit1: () => grade(1),
        Digit2: () => grade(-1),
        KeyG: auto,
        Space: start,
      }[e.code];
      if (fn) {
        e.preventDefault();
        fn();
      }
    },
    { signal: abort.signal },
  );
  fresh();
  raf = requestAnimationFrame(loop);
  return { exit };
}
