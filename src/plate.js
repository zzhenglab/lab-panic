import { learner } from "./reward.js";
import { plateScene } from "./plate-scene.js";

export function openPlate(back, note, touch, vials) {
  const el = document.getElementById("lesson");
  el.hidden = false;
  const $ = (id) => el.querySelector("#" + id);
  el.innerHTML = `<div id="plateLab">
  <header><button id="vials">‹ Vials</button>
  <div><small>REINFORCEMENT LEARNING</small><b id="plateTitle"></b></div>
  <button id="cam96"></button><button id="clear96" aria-label="Restart">↻</button></header>
  <div id="plateField"><div id="memory96"></div></div>
  <div id="platePanel">
    <div id="plateTrack"><b id="plateCount"></b><div id="strips"></div><b id="plateScore"></b></div>
    <div id="match96"></div><div id="explain96" aria-live="polite"></div>
    <div id="choices96">
    <button id="run96" class="lit"></button>
    <button id="yes96" aria-label="Reward match">✓ +1</button><button id="no96" aria-label="Penalize mismatch">✕ −1</button>
    <button id="auto96"></button>
    </div>
  </div></div>`;
  const scene = plateScene($("plateField"));
  const abort = new AbortController();
  const names = ["Blue", "Pink", "Gold"];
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
      ? "96 wells · Test"
      : "96 wells · Train";
    $("cam96").textContent =
      (touch ? "" : "V · ") + ["Eye", "Plate", "Lab"][s.view];
    $("plateCount").textContent = "Column " + (s.col + 1) + " / 12";
    $("plateScore").textContent = s.score * 8 + " / 96 matched";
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
      "Learned" +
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
      "Target " +
      chip(goal) +
      "　" +
      "Robot " +
      (mode === "drop" && s.stroke < 0.72 ? "…" : chip(s.action));
    let why = touch
      ? "Match? Give +1. Mismatch? Give −1."
      : "Press 1 for a match (+1) or 2 for a mismatch (−1).";
    if (intro) {
      row =
        mode === "intro" ? "Humanoid + liquid handler" : "Loading the plate…";
      why = "Teach the robot which color goes with each shape.";
    } else if (summary) {
      row = s.test
        ? "Training " +
          s.trainScore * 8 +
          " → " +
          "Test " +
          s.score * 8 +
          " / 96"
        : "Training · " + s.score * 8 + " / 96";
      why = s.test
        ? s.score === 12
          ? "Perfect! It remembered all three colors."
          : "Try again. It learns from your rewards, even the mistakes."
        : "New order. Same shapes. No more hints.";
    } else if (s.test) why = "Testing without feedback";
    else if (mode === "reward") {
      const good = correctReward() === s.graded;
      why =
        (s.graded > 0 ? "+1  " : "−1  ") +
        (good
          ? s.graded > 0
            ? "It will favor this color."
            : "It will try a different color."
          : "Careful! It trusts your score.");
    } else if (mode === "drop")
      why = s.auto
        ? "Auto is scoring each choice."
        : "Each choice fills eight wells.";
    $("match96").innerHTML = row;
    $("explain96").textContent = why;
    $("run96").hidden = !(mode === "intro" || summary);
    $("run96").textContent =
      mode === "report"
        ? "Test on a new plate"
        : mode === "done"
          ? "Train again"
          : "Load plate";
    $("yes96").hidden = $("no96").hidden = !train;
    $("yes96").disabled = $("no96").disabled = !review || s.auto;
    $("auto96").hidden = !train;
    $("auto96").textContent = s.auto ? "Manual" : "Auto-score";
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
  document.getElementById("lab").addEventListener(
    "webglcontextrestored",
    () => {
      dirty = true;
    },
    { signal: abort.signal },
  );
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
