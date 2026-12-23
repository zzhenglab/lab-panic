import { makeRoom, draw, project, floor, resize, adapt } from "./room.js";
import {
  newGame,
  tick,
  target,
  nearbyAction,
  go,
  act,
  layout,
  clamp,
  distance,
  rounds,
} from "./play.js";
const $ = (id) => document.getElementById(id);
function store(k, v) {
  try {
    let key = "lp-web-1-" + k;
    if (v !== undefined) localStorage.setItem(key, v);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
let sound = store("sound") !== "off";

let g,
  mode = "home",
  touch =
    matchMedia("(pointer:coarse)").matches ||
    (!matchMedia("(any-pointer:fine)").matches && navigator.maxTouchPoints > 0),
  keys = {},
  stick = [0, 0],
  padId = null,
  toastTimer,
  ctx;
addEventListener(
  "pointerdown",
  (e) => {
    if (mode === "home" || mode === "levels")
      touch = e.pointerType === "touch" || e.pointerType === "pen";
    if (mode === "game" && !touch && e.pointerType === "touch") {
      touch = g.touch = true;
      $("game").classList.add("touch");
      resize(g);
    }
  },
  true,
);
const music = new Audio();
music.loop = true;
music.volume = 0.22;
function playMusic() {
  if (!sound) return;
  if (!music.src) music.src = "loop.mp3";
  music.play().catch(() => {});
}
function note(f = 550, n = 1) {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  for (let j = 0; j < n; j++) {
    const osc = ctx.createOscillator(),
      vol = ctx.createGain(),
      t = ctx.currentTime + j * 0.088;
    osc.frequency.value = f * [1, 1.25, 1.5, 2][j];
    vol.gain.setValueAtTime(0.105, t);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.29);
  }
}
const paths = {
  play: "M6 3L21 12 6 21Z",
  levels: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
  help: "M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17v.1",
  sound: "M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19",
  mute: "M3 9H7L12 5V19L7 15H3ZM16 9l6 6m0-6-6 6",
  full: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  pause: "M6 4H9V20H6ZM15 4H18V20H15Z",
  clock: "M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12M12 6V12L16 14",
  star: "M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12M15 12A3 3 0 1 0 9 12A3 3 0 1 0 15 12",
  flask: "M9 3H15M10 3V10L3 20Q3 21 5 21H19Q21 21 21 20L14 10V3M7 15H17",
  link: "M9 15L15 9M10 7L13 4A5 5 0 0 1 20 11L17 14M14 17L11 20A5 5 0 0 1 4 13L7 10",
};
function icon(k) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (["play", "pause", "star", "levels"].includes(k)
      ? "currentColor"
      : "none") +
    '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
const names = () => [
  "First splash",
  "Double spin",
  "Crystal ID",
  "Penguin crossing",
  "Lab relay",
  "Final rush",
];
const devices = () => [
  "Samples",
  "Sonic bath",
  "Centrifuge",
  "PXRD",
  "Dispatch",
];
const lessons = () => [
  "Ultrasound helps break up clumps in a liquid.",
  "A centrifuge separates components by spinning them.",
  "Crystals leave distinctive X-ray diffraction patterns.",
  "While one instrument runs, you can start another sample.",
  "The order matters. A spin separates particles that a bath can disperse.",
  "Scientists compare diffraction peaks to identify crystalline phases.",
];
const best = (i) => Number(store("best" + i)) || 0;
import { bonus } from "./bonus.js";
const challenge = /^#round=([1-6])&score=(\d{1,4})$/.exec(location.hash);
const entry = challenge ? Number(challenge[1]) - 1 : 0;
import { openLesson } from "./lesson.js";
import { openPlate } from "./plate.js";
let training;
function learn(plate = false) {
  mode = "lesson";
  clearInput();
  g = null;
  $("home").hidden = document.querySelector("nav").hidden = true;
  try {
    training = (plate ? openPlate : openLesson)(
      () => {
        training = null;
        home();
      },
      note,
      touch,
      () => learn(!plate),
    );
  } catch (e) {
    console.error(e);
    $("lesson").hidden = true;
    modal(
      "error",
      "<h1>WebGL 2</h1><p>" +
        "Enable WebGL 2 to use the 3D simulator." +
        "</p>",
      [["Back", home]],
    );
  }
}
$("learn").onclick = () => learn();
function menu() {
  $("steamDate").textContent = "Full version coming to Steam · Jan 15, 2027";
  $("learn").innerHTML = icon("flask") + "Learn Robotic Synthesis";
  $("play").innerHTML =
    icon("play") + (challenge ? "Beat " + challenge[2] + " pts" : "Play now");
  $("levels").innerHTML = icon("levels") + "Levels";
  $("help").innerHTML = icon("help") + "How to play";
  $("about").innerHTML = icon("flask") + "About the lab";
  $("share").innerHTML = icon("link") + "Share";

  $("audio").innerHTML = icon(sound ? "sound" : "mute");
  $("audio").title = sound ? "Mute" : "Sound on";
  $("full").innerHTML = icon("full");
  $("full").hidden = !document.fullscreenEnabled;
  $("full").title = "Fullscreen";
  $("pause").innerHTML = icon("pause");
  $("pause").setAttribute("aria-label", "Pause");
}
function modal(name, body, buttons) {
  mode = name;
  clearInput();
  $("home").inert =
    $("game").inert =
    document.querySelector("nav").inert =
      true;
  $("veil").hidden = false;
  $("panel").dataset.screen = name;
  $("panel").innerHTML = body;
  buttons.forEach(([name, fn], i) => {
    let b = document.createElement("button");
    b.textContent = name;
    if (!i) {
      b.className = "gold big";
      $("panel").append(b);
    } else {
      if (i === 1)
        $("panel").insertAdjacentHTML("beforeend", '<div class="row"></div>');
      $("panel").lastElementChild.append(b);
    }
    b.onclick = fn;
  });
  $("panel").scrollTop = 0;
  $("panel").focus({ preventScroll: true });
}
function home() {
  mode = "home";
  $("home").inert = document.querySelector("nav").inert = false;
  $("panel").replaceChildren();
  music.pause();
  $("veil").hidden = $("game").hidden = true;
  $("home").hidden = document.querySelector("nav").hidden = false;
  clearInput();
  g = null;
  menu();
}
function levels() {
  modal(
    "levels",
    "<h1>" +
      "Pick a round" +
      '</h1><div class="choices">' +
      names()
        .map(
          (name, i) =>
            '<button data-level="' +
            i +
            '"><small>0' +
            (i + 1) +
            " · " +
            rounds[i].time +
            "s</small>" +
            name +
            "<b>" +
            (best(i) ? "★ " + best(i) : "—") +
            "</b></button>",
        )
        .join("") +
      "</div>",
    [["Back", home]],
  );
  document
    .querySelectorAll("[data-level]")
    .forEach((b) => (b.onclick = () => start(+b.dataset.level)));
}
const inputHelp = () =>
  touch
    ? "Tap a station to drive there and use it. Or steer with your left thumb and tap the yellow button. In robot view, steer left or right to turn."
    : "Drive with WASD or arrows. Press Space to use a station. Click a station or press Enter to drive there automatically. V switches views. Esc pauses.";
$("play").onclick = () => start(entry);
$("levels").onclick = levels;
$("help").onclick = () =>
  modal(
    "help",
    "<h1>" +
      "How to play" +
      "</h1><p>" +
      "Take a rack to the glowing instrument. Collect it when ready, then bring it to Dispatch." +
      "</p><p>" +
      inputHelp() +
      "</p><p>" +
      "Drive in robot view for 2.5 seconds to earn five seconds of double base points and faster wheels." +
      "</p>",
    [
      ["Play now", () => start(entry)],
      ["Back", home],
    ],
  );
$("about").onclick = () =>
  modal(
    "about",
    "<h1>" +
      "From our lab" +
      "</h1><p>" +
      "We study how robots can do chemistry. In Lab Panic! you get to drive one, and our penguin gets the run of the lab." +
      "</p><p>" +
      "Made by Zheng Lab. This free browser edition has six solo rounds and a robotic synthesis simulator. Real experiments take a little longer." +
      "</p><p>" +
      "Scores stay on this device. No research data is collected." +
      '</p><p><a href="credits.txt" target="_blank" rel="noopener">Credits</a> · <a href="https://github.com/zzhenglab/lab-panic" target="_blank" rel="noopener">GitHub</a></p>',
    [["Back", home]],
  );
$("audio").onclick = () => {
  sound = !sound;
  store("sound", sound ? "on" : "off");
  if (!sound) music.pause();
  else note(660, 2);
  menu();
};

$("full").onclick = () => {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => {});
};
async function share(score = "") {
  let url = location.origin + location.pathname;
  if (score && g) url += "#round=" + (g.level + 1) + "&score=" + g.score;
  try {
    if (navigator.share) {
      await navigator.share({
        title: "Lab Panic! Lite",
        text: score || "Can you beat the lab clock?",
        url,
      });
      return;
    }
    await navigator.clipboard.writeText((score ? score + " " : "") + url);
    let b = $("copy") || $("share");
    let old = b.innerHTML;
    b.textContent = "Copied!";
    setTimeout(() => (b.innerHTML = old), 1500);
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copy this link", url);
  }
}
$("share").onclick = () => share();
function pause() {
  if (mode !== "game") return;
  music.pause();
  modal(
    "pause",
    "<h1>" +
      "Paused" +
      "</h1><p>" +
      inputHelp() +
      '</p><p><button id="guide"></button> <button id="mute"></button></p>',
    [
      ["Resume", resume],
      ["Restart", () => start(g.level)],
      ["Menu", home],
    ],
  );
  const update = () => {
    $("guide").textContent = g.guide ? "Route on" : "Route off · +25";
    $("mute").innerHTML = icon(sound ? "sound" : "mute");
    $("mute").setAttribute("aria-label", sound ? "Mute" : "Turn on sound");
  };
  $("guide").onclick = () => {
    g.guide = !g.guide;
    update();
  };
  $("mute").onclick = () => {
    $("audio").click();
    update();
  };
  update();
}
function resume() {
  $("panel").replaceChildren();
  mode = "game";
  $("game").inert = false;
  $("veil").hidden = true;
  playMusic();
  last = performance.now();
}
function finish() {
  music.pause();
  let win = g.done === g.goal;
  if (win) g.score += Math.ceil(g.time) * 2;
  if (g.score > best(g.level)) store("best" + g.level, g.score);
  note(win ? 540 : 220, win ? 4 : 2);
  let next = g.level + 1;
  modal(
    "end",
    "<small>" +
      names()[g.level] +
      " · " +
      g.done +
      "/" +
      g.goal +
      '</small><div class="stars">' +
      (win
        ? g.time > g.timeLimit * 0.28
          ? "★★★"
          : "★★☆"
        : g.done
          ? "★☆☆"
          : "☆☆☆") +
      "</div><h1>" +
      (win && challenge && g.level === entry && g.score > Number(challenge[2])
        ? "Challenge won!"
        : win
          ? g.time <= 5
            ? "Just in time!"
            : "Lab cleared!"
          : "Time’s up!") +
      "</h1><h2>" +
      g.score +
      " pts · Best " +
      best(g.level) +
      "</h2><p>" +
      lessons()[g.level] +
      '</p><p><button id="copy">' +
      icon("link") +
      "Share score" +
      "</button></p>",
    [
      win
        ? next < 6
          ? ["Next round", () => start(next)]
          : ["All rounds", levels]
        : ["Try again", () => start(g.level)],
      win ? ["Replay", () => start(g.level)] : ["Levels", levels],
      ["Menu", home],
    ],
  );
  $("copy").onclick = () =>
    share(
      "Lab Panic! Lite · " +
        names()[g.level] +
        " · " +
        g.score +
        " points. Your turn!",
    );
}
function toast(s) {
  clearTimeout(toastTimer);
  $("toast").textContent = s;
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 1350);
}
function offerBonus(spin) {
  g.asked = true;
  const { prompt, correct } = bonus(spin);
  const choose = (i) => {
    resume();
    if (i === correct) {
      g.score += 75;
      toast("Perfect! +75");
      note(620, 3);
    } else if (i !== null) {
      toast("Answer: " + (correct ? "B" : "A"));
      note(280);
    }
  };
  modal("bonus", prompt, [["Skip", () => choose(null)]]);
  document
    .querySelectorAll("[data-answer]")
    .forEach((b) => (b.onclick = () => choose(Number(b.dataset.answer))));
}
function celebrate() {
  if (
    !Element.prototype.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const badge = $("stats").children[1];
  if (!badge) return;
  const bounds = badge.getBoundingClientRect();
  for (let i = 0; i < 9; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.left = bounds.left + bounds.width / 2 + "px";
    spark.style.top = bounds.bottom + "px";
    spark.style.background = ["#ffda39", "#54ffe5", "#ff819c"][i % 3];
    $("game").append(spark);
    const x = Math.cos(i * 2.4) * (i % 2 ? 54 : 32);
    const y = Math.sin(i * 2.4) * 26;
    const animation = spark.animate(
      [
        { transform: "scale(0.6)" },
        {
          transform: "translate(" + x + "px," + y + "px) rotate(140deg)",
          opacity: 1,
          offset: 0.4,
        },
        {
          transform:
            "translate(" + x * 1.4 + "px," + (y + 44) + "px) rotate(320deg)",
          opacity: 0,
        },
      ],
      { duration: 450 + (i % 3) * 65 },
    );
    animation.onfinish = () => spark.remove();
  }
}
function signal(k, n) {
  if (k === "perfect" || k === "score" || k === "boost") celebrate();
  if (k === "start" && !g.asked) {
    const spin = [1, 4].includes(g.level);
    if (
      (spin || [2, 5].includes(g.level)) &&
      g.sites[spin ? 2 : 3].job?.wait >= 3
    )
      offerBonus(spin);
  }
  const messages = {
    ready: "Ready to collect!",
    bump: g.riding ? "Penguin express!" : "Penguin crossing!",
    boost: "Frenzy!  2× points",
    wrong: g.guide ? "Follow the yellow marker" : "Check the task above",
    wait: "Collect when it turns green",
    closer: "Move closer",
    score: "+" + n + (g.streak > 1 ? "  ×" + g.streak + " streak" : ""),
    swap: "Rack swap!",
  };
  if (k === "perfect") toast("Perfect timing! +35");
  else if (k === "ready") return note(770, 2);
  else if (messages[k]) toast(messages[k]);
  note(
    {
      ready: 770,
      bump: 174,
      boost: 670,
      score: 590,
      wrong: 182,
      wait: 270,
      closer: 240,
      start: 440,
    }[k] || 530,
    ["score", "boost"].includes(k) ? 4 : k === "ready" ? 2 : 1,
  );
}
function start(i) {
  clearInput();
  g = newGame(i, touch, signal);
  g.timeLimit = g.time;
  try {
    makeRoom(g);
  } catch (e) {
    console.error(e);
    modal(
      "error",
      "<h1>WebGL 2</h1><p>" +
        "This 3D lab needs WebGL 2. Try a recent browser with hardware acceleration enabled." +
        "</p>",
      [["Back", home]],
    );
    return;
  }
  document.querySelector("nav").hidden = $("home").hidden = true;
  $("game").hidden = false;
  $("game").classList.toggle("touch", touch);
  $("markers").replaceChildren();
  g.sites.forEach((s, i) => {
    let b = document.createElement("div");
    b.className = "label";
    b.onpointerdown = (e) => {
      e.stopPropagation();
      if (mode === "game") go(g, i);
    };
    $("markers").append(b);
  });
  $("keys").textContent = "WASD Move · Space Use · Enter Go · Esc Pause";
  html("action", "Use");
  $("toast").textContent = "";
  note(470, 2);
  resume();
}
$("pause").onclick = pause;
function changeView() {
  if (mode !== "game") return;
  g.fp = !g.fp;
  g.dest = null;
  g.vx = g.vz = 0;
  if (g.fp) {
    let p = g.sites[target(g)];
    g.yaw = Math.atan2(p.x - g.x, p.z - g.z);
    if (g.started) toast(touch ? "Push up to drive" : "W forward · A/D turn");
  }
  note(420, 2);
}
$("view").onclick = changeView;
function use() {
  if (mode === "game") {
    g.dest = null;
    g.started = true;
    act(g);
  }
}
$("action").onpointerdown = use;
function clearInput() {
  keys = {};
  stick = [0, 0];
  padId = null;
  $("knob").style.transform = "";
}
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  let k = e.code;
  if (mode === "lesson") return;
  if (
    mode !== "game" &&
    e.target.tagName === "BUTTON" &&
    ["Enter", "Space"].includes(k)
  )
    return;
  if (
    [
      "Space",
      "ArrowUp",
      "ArrowDown",
      "ArrowRight",
      "ArrowLeft",
      "Enter",
    ].includes(k)
  )
    e.preventDefault();
  if (e.repeat) return;
  if (k === "Escape") {
    if (mode === "game") pause();
    else if (mode === "pause" || mode === "bonus") resume();
    else home();
    return;
  }
  if (mode === "home" && k === "Enter") {
    start(entry);
    return;
  }
  if (mode === "bonus" && ["KeyA", "KeyB"].includes(k)) {
    document.querySelectorAll("[data-answer]")[k === "KeyA" ? 0 : 1].click();
    return;
  }
  if (mode !== "game") {
    if (k === "Enter") $("panel").querySelector(".gold")?.click();
    return;
  }
  keys[k] = 1;
  if (k === "Space") use();
  if (k === "Enter") go(g, target(g));
  if (k === "KeyV") changeView();
  if (k === "KeyH") {
    g.guide = !g.guide;
    toast(g.guide ? "Route on" : "No route · +25 per delivery");
  }
});
addEventListener("keyup", (e) => delete keys[e.code]);
addEventListener("blur", pause);
$("lab").addEventListener("webglcontextlost", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
const pad = $("pad");
function movePad(e) {
  if (e.pointerId !== padId) return;
  let r = pad.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    z = e.clientY - r.y - r.height / 2,
    s = Math.max(r.width * 0.29, Math.hypot(x, z));
  const amount = Math.hypot(x, z) / s;
  const gain = amount > 0.13 ? (amount - 0.13) / (0.87 * amount) : 0;
  stick = [(x / s) * gain, (z / s) * gain];
  $("knob").style.transform =
    "translate(" +
    (x / s) * r.width * 0.27 +
    "px," +
    (z / s) * r.width * 0.27 +
    "px)";
}
pad.onpointerdown = (e) => {
  if (padId !== null || mode !== "game") return;
  padId = e.pointerId;
  pad.setPointerCapture(padId);
  movePad(e);
};
pad.onpointermove = movePad;
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (padId === e.pointerId) {
        padId = null;
        stick = [0, 0];
        $("knob").style.transform = "";
      }
    };
$("markers").onpointerdown = (e) => {
  if (mode !== "game") return;
  let x = e.clientX,
    y = e.clientY;
  let hits = g.active
    .map((i) => {
      let s = g.sites[i],
        [a, b, ok] = project(s.x, 1.2, s.z);
      return [i, ok ? Math.hypot(a - x, b - y) : Infinity];
    })
    .sort((a, b) => a[1] - b[1]);
  if (hits[0][1] < Math.min(innerWidth / 8, innerHeight / 9)) {
    go(g, hits[0][0]);
    return;
  }
  let p = floor(x, y);
  if (p && !g.fp) {
    g.dest = {
      x: clamp(p[0], 2 - g.X, g.X - 2),
      z: clamp(p[1], 2 - g.Z, g.Z - 2),
    };
    g.started = true;
  }
};
addEventListener("resize", () => {
  if (g && ["pause", "game", "bonus"].includes(mode)) {
    if (innerHeight > innerWidth * 1.08 === (g.X === 4)) resize(g);
    else {
      clearInput();
      layout(g);
      makeRoom(g);
    }
  }
});
function html(id, v) {
  let b = $(id);
  if (b.last !== v) {
    b.innerHTML = v;
    b.last = v;
  }
}
function hud() {
  let i = g.target,
    p = g.sites[i],
    near = distance(g, p) <= 1.32,
    waiting = p.job?.wait > 0;
  const d = devices();
  let verb =
    i === 0
      ? "Pick up"
      : i === 4
        ? "Deliver"
        : waiting
          ? "Wait"
          : g.carry
            ? "Load"
            : "Collect";
  const local = nearbyAction(g, i);
  const canUse = distance(g, g.sites[local]) <= 1.32;
  const button =
    local === 0
      ? "Pick up"
      : local === 4
        ? "Deliver"
        : g.sites[local].job?.wait > 0
          ? "Wait"
          : g.carry
            ? g.sites[local].job
              ? "Swap"
              : "Load"
            : "Collect";
  html("action", canUse ? button : "Use");
  $("action").classList.toggle("available", canUse && button !== "Wait");
  html(
    "task",
    "<small>0" +
      (g.level + 1) +
      " · " +
      names()[g.level] +
      "　" +
      g.done +
      "/" +
      g.goal +
      '</small><span class="headline">' +
      verb +
      " · " +
      d[i] +
      "</span>",
  );
  const time = Math.ceil(g.time);
  const half = g.time <= g.timeLimit / 2;
  const urgent = time <= 10 && time > 0 && g.done < g.goal;
  if (half && !g.halfway) {
    g.halfway = g.clock;
    note(415, 2);
  }
  if (urgent && g.lastTick !== time) {
    g.lastTick = time;
    note(time > 5 ? 465 : 660 + (5 - time) * 65);
  }
  const call = urgent
    ? time === 10
      ? "10 seconds!"
      : time <= 5
        ? time
        : ""
    : half && g.clock - g.halfway < 2.1
      ? "Halfway!"
      : "";
  $("game").classList.toggle("rush", urgent);
  $("stats").classList.toggle("half", half);
  html(
    "stats",
    "<strong>" +
      icon("clock") +
      Math.floor(time / 60) +
      ":" +
      String(time % 60).padStart(2, "0") +
      "</strong><strong>" +
      icon("star") +
      g.score +
      "</strong>" +
      (call ? '<span class="clockCall">' + call + "</span>" : ""),
  );
  let hint = "";
  g.sites.forEach((s, j) => {
    let [x, y, ok] = project(s.x, j === 3 ? 2.55 : j === 0 ? 2.43 : 2.14, s.z),
      b = $("markers").children[j],
      hot = j === i;
    let on =
      g.active.includes(j) &&
      ok &&
      x > 0 &&
      x < innerWidth &&
      y > 0 &&
      y < innerHeight;
    b.hidden = !on;
    if (on) {
      let title =
        d[j] +
        (s.job
          ? s.job.wait > 0
            ? " " + Math.ceil(s.job.wait) + "s"
            : s.job.wait > -1.35
              ? " +35"
              : " ✓"
          : "");
      if (b.textContent !== title) b.textContent = title;
      let name =
        "label" +
        (s.job ? (s.job.wait > 0 ? " busy" : " ready") : "") +
        (hot && g.guide ? " hot" : "");
      if (b.className !== name) b.className = name;
      if (s.job?.wait > 0)
        b.style.setProperty(
          "--progress",
          Math.floor(100 * (1 - s.job.wait / s.job.duration)) + "%",
        );
      if (!g.fp && (j === 1 || j === 2) && g.X === 4) {
        const space = Math.min(0.205 * innerWidth, 75);
        x =
          s.x < 0
            ? Math.min(x, innerWidth / 2 - space)
            : Math.max(x, innerWidth / 2 + space);
      }
      let margin = innerWidth < 680 ? 52 : 74;
      b.style.left = clamp(x, margin, innerWidth - margin) + "px";
      b.style.top =
        clamp(
          y,
          g.X === 4
            ? innerWidth <= 680
              ? 100
              : 125
            : x > innerWidth * 0.32 && x < innerWidth * 0.68
              ? 42
              : innerHeight < 560
                ? 89
                : 115,
          innerHeight - 46,
        ) + "px";
      b.style.zIndex = hot ? 2 : 1;
    } else if (g.fp && hot) {
      let angle = Math.atan2(s.x - g.x, s.z - g.z) - g.yaw;
      hint = (Math.sin(angle) > 0 ? "◀ " : "▶ ") + d[i];
    }
  });
  if (!g.started && g.fp)
    hint = touch
      ? "Push up to drive · steer to turn"
      : "W/S to drive · A/D to turn";
  else if (!g.started)
    hint =
      g.level === 0
        ? touch
          ? "Tap Samples to drive there"
          : "Click Samples or drive with WASD"
        : [
            "",
            "Spin a second rack during the bath",
            "PXRD reads a crystal’s fingerprint",
            "Dodge the penguin!",
            "Watch for the penguin on wheels!",
            "Chain fast deliveries for bonuses",
          ][g.level];
  else if (canUse && button !== "Wait")
    hint = touch ? "Tap " + button + " or the station" : "Space · " + button;
  else if (waiting && near) hint = "Collect on green for +35";
  else if (g.boost) hint = "Frenzy ×2  " + Math.ceil(g.boost) + "s";
  else if (g.level === 0 && !g.fp && !g.dest && !hint && !waiting)
    hint = touch ? "Tap " + d[i] : "Click " + d[i] + " or press Enter";
  else if (g.level === 1 && !g.fp && !hint)
    hint = "Try robot view for a 2× boost";
  html("hint", hint);
  html("view", icon("eye") + (touch ? "" : "V · ") + (g.fp ? "Map" : "Robot"));
  $("view").style.setProperty(
    "--power",
    (g.boost ? g.boost * 20 : g.charge * 40) + "%",
  );
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (mode !== "game") return;
  let dt = Math.min(0.12, (now - last) / 1000);
  adapt(g, dt);
  last = now;
  let dx =
      stick[0] +
      (keys.KeyD || keys.ArrowRight || 0) -
      (keys.KeyA || keys.ArrowLeft || 0),
    dz =
      stick[1] +
      (keys.KeyS || keys.ArrowDown || 0) -
      (keys.KeyW || keys.ArrowUp || 0);
  while (mode === "game" && dt > 0 && g.done < g.goal && g.time > 0) {
    let step = Math.min(dt, 1 / 60);
    tick(g, step, dx, dz);
    dt -= step;
  }
  g.target = target(g);
  draw(g, now / 1000);
  hud();
  if (g.done === g.goal || g.time <= 0) finish();
}
menu();
if (location.hash === "#learn" || location.hash === "#plate")
  learn(location.hash === "#plate");
requestAnimationFrame(frame);
