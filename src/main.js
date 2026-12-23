import { makeRoom, draw, project, floor, resize, adapt } from "./room.js";
import {
  newGame,
  tick,
  target,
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
let zh = (store("lang") || navigator.language).startsWith("zh"),
  sound = store("sound") !== "off";
const tr = (en, cn) => (zh ? cn : en);
let g,
  mode = "home",
  touch =
    matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0,
  keys = {},
  stick = [0, 0],
  padId = null,
  toastTimer,
  ctx;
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
const names = () =>
  tr(
    [
      "First splash",
      "Double spin",
      "Crystal ID",
      "Penguin crossing",
      "Lab relay",
      "Final rush",
    ],
    ["超声初体验", "双线开工", "晶体指纹", "企鹅出没", "样品接力", "最后冲刺"],
  );
const devices = () =>
  tr(
    ["Samples", "Sonic bath", "Centrifuge", "PXRD", "Dispatch"],
    ["取样台", "超声浴", "离心机", "粉末衍射", "交付台"],
  );
const lessons = () =>
  tr(
    [
      "Ultrasound helps break up clumps in a liquid.",
      "A centrifuge separates components by spinning them.",
      "Crystals leave distinctive X-ray diffraction patterns.",
      "While one instrument runs, you can start another sample.",
      "The order matters. A spin separates particles that a bath can disperse.",
      "Scientists compare diffraction peaks to identify crystalline phases.",
    ],
    [
      "超声波能帮助分散液体中聚成团的颗粒。",
      "离心机靠高速旋转分离样品中的不同组分。",
      "晶体结构不同，X 射线衍射图样也不同。",
      "仪器运行时，正好可以准备下一份样品。",
      "顺序很重要。超声能分散颗粒，离心能把它们分离出来。",
      "比较衍射峰的位置，可以帮助鉴定晶相。",
    ],
  );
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
      tr,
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
        tr("Enable WebGL 2 to use the 3D simulator.", "请启用 WebGL 2。") +
        "</p>",
      [[tr("Back", "返回"), home]],
    );
  }
}
$("learn").onclick = () => learn();
function menu() {
  $("steamDate").textContent = tr(
    "Full version coming to Steam · Jan 15, 2027",
    "完整版将于 2027 年 1 月 15 日登陆 Steam",
  );
  $("learn").innerHTML =
    icon("flask") + tr("Learn Robotic Synthesis", "机器人合成入门");
  $("play").innerHTML =
    icon("play") +
    (challenge
      ? tr("Beat " + challenge[2] + " pts", "挑战 " + challenge[2] + " 分")
      : tr("Play now", "开始游戏"));
  $("levels").innerHTML = icon("levels") + tr("Levels", "选关");
  $("help").innerHTML = icon("help") + tr("How to play", "玩法");
  $("about").innerHTML = icon("flask") + tr("About the lab", "关于实验室");
  $("share").innerHTML = icon("link") + tr("Share", "分享");
  $("lang").textContent = tr("中文", "EN");
  $("audio").innerHTML = icon(sound ? "sound" : "mute");
  $("audio").title = sound ? tr("Mute", "静音") : tr("Sound on", "打开声音");
  $("full").innerHTML = icon("full");
  $("full").hidden = !document.fullscreenEnabled;
  $("full").title = tr("Fullscreen", "全屏");
  $("pause").innerHTML = icon("pause");
  document.documentElement.lang = zh ? "zh-CN" : "en";
}
function modal(name, body, buttons) {
  mode = name;
  clearInput();
  $("veil").hidden = false;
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
}
function home() {
  mode = "home";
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
      tr("Pick a round", "选择关卡") +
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
    [[tr("Back", "返回"), home]],
  );
  document
    .querySelectorAll("[data-level]")
    .forEach((b) => (b.onclick = () => start(+b.dataset.level)));
}
const inputHelp = () =>
  touch
    ? tr(
        "Tap a bench to drive and use it, or steer with your left thumb and tap Use. In robot view, steer left or right to turn.",
        "轻点工作台，机器人会过去操作。也可以用左手摇杆移动，右手点操作。机器人视角下，左右推摇杆转向。",
      )
    : tr(
        "WASD or arrows to drive. Space to use. Or click a station. Press V for robot view, then A/D to turn. Esc pauses.",
        "方向键或 WASD 移动，空格操作，也可以点击工作台。按 V 切换机器人视角，A/D 转向。Esc 暂停。",
      );
$("play").onclick = () => start(entry);
$("levels").onclick = levels;
$("help").onclick = () =>
  modal(
    "help",
    "<h1>" +
      tr("How to play", "怎么玩") +
      "</h1><p>" +
      tr(
        "Take a rack to the glowing instrument. Collect it when ready, then bring it to Dispatch.",
        "取一架样品，送到发光的仪器。完成后取回样品，再送到交付台。",
      ) +
      "</p><p>" +
      inputHelp() +
      "</p><p>" +
      tr(
        "Drive in robot view for 2.5 seconds to earn five seconds of double base points and faster wheels.",
        "在机器人视角行驶 2.5 秒，触发 5 秒加速，交付基础分翻倍。",
      ) +
      "</p>",
    [
      [tr("Play now", "开始游戏"), () => start(entry)],
      [tr("Back", "返回"), home],
    ],
  );
$("about").onclick = () =>
  modal(
    "about",
    "<h1>" +
      tr("From our lab", "来自实验室") +
      "</h1><p>" +
      tr(
        "We study how robots can do chemistry. In Lab Panic! you get to drive one, and our penguin gets the run of the lab.",
        "我们研究怎样让机器人做化学实验。在这里你负责开机器人，企鹅负责捣乱。",
      ) +
      "</p><p>" +
      tr(
        "Made by Zheng Lab. This free browser edition has six solo rounds and a robotic synthesis simulator. Real experiments take a little longer.",
        "郑课题组制作。网页版有六个单人关卡和机器人合成练习，真正的实验可没这么快。",
      ) +
      "</p><p>" +
      tr(
        "Scores stay on this device. No research data is collected.",
        "成绩只保存在本机，不采集科研数据。",
      ) +
      '</p><p><a href="credits.txt" target="_blank" rel="noopener">Credits</a> · <a href="https://github.com/zzhenglab/lab-panic" target="_blank" rel="noopener">GitHub</a></p>',
    [[tr("Back", "返回"), home]],
  );
$("audio").onclick = () => {
  sound = !sound;
  store("sound", sound ? "on" : "off");
  if (!sound) music.pause();
  else note(660, 2);
  menu();
};
$("lang").onclick = () => {
  zh = !zh;
  store("lang", zh ? "zh" : "en");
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
        text: score || tr("Can you beat the lab clock?", "来实验室挑战一下？"),
        url,
      });
      return;
    }
    await navigator.clipboard.writeText((score ? score + " " : "") + url);
    let b = $("copy") || $("share");
    let old = b.innerHTML;
    b.textContent = tr("Copied!", "已复制");
    setTimeout(() => (b.innerHTML = old), 1500);
  } catch (e) {
    if (e.name !== "AbortError") prompt(tr("Copy this link", "复制链接"), url);
  }
}
$("share").onclick = () => share();
function pause() {
  if (mode !== "game") return;
  music.pause();
  modal(
    "pause",
    "<h1>" +
      tr("Paused", "暂停") +
      "</h1><p>" +
      inputHelp() +
      '</p><p><button id="guide"></button> <button id="mute"></button></p>',
    [
      [tr("Resume", "继续"), resume],
      [tr("Restart", "重新开始"), () => start(g.level)],
      [tr("Menu", "主菜单"), home],
    ],
  );
  const update = () => {
    $("guide").textContent = g.guide
      ? tr("Route on", "路线开启")
      : tr("Route off · +25", "关闭路线 · +25");
    $("mute").innerHTML = icon(sound ? "sound" : "mute");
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
        ? tr("Challenge won!", "挑战成功！")
        : tr(
            win
              ? g.time <= 5
                ? "Just in time!"
                : "Lab cleared!"
              : "Time’s up!",
            win ? (g.time <= 5 ? "压哨交付！" : "实验完成！") : "时间到！",
          )) +
      "</h1><h2>" +
      g.score +
      tr(" pts · Best ", " 分 · 最高 ") +
      best(g.level) +
      "</h2><p>" +
      lessons()[g.level] +
      '</p><p><button id="copy">' +
      icon("link") +
      tr("Share score", "分享成绩") +
      "</button></p>",
    [
      win
        ? next < 6
          ? [tr("Next round", "下一关"), () => start(next)]
          : [tr("All rounds", "全部关卡"), levels]
        : [tr("Try again", "再来一次"), () => start(g.level)],
      win
        ? [tr("Replay", "再玩一次"), () => start(g.level)]
        : [tr("Levels", "选关"), levels],
      [tr("Menu", "主菜单"), home],
    ],
  );
  $("copy").onclick = () =>
    share(
      "Lab Panic! Lite · " +
        names()[g.level] +
        " · " +
        g.score +
        tr(" points. Your turn!", " 分，轮到你了！"),
    );
}
function toast(s) {
  clearTimeout(toastTimer);
  $("toast").textContent = s;
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 1350);
}
function offerBonus(spin) {
  g.asked = true;
  const { prompt, correct } = bonus(tr, spin);
  const choose = (i) => {
    resume();
    if (i === correct) {
      g.score += 75;
      toast(tr("Perfect! +75", "答对了！+75"));
      note(620, 3);
    } else if (i !== null) {
      toast(tr("Answer: ", "答案是 ") + (correct ? "B" : "A"));
      note(280);
    }
  };
  modal("bonus", prompt, [[tr("Skip", "跳过"), () => choose(null)]]);
  document
    .querySelectorAll("[data-answer]")
    .forEach((b) => (b.onclick = () => choose(Number(b.dataset.answer))));
}
function signal(k, n) {
  if (k === "start" && !g.asked) {
    const spin = [1, 4].includes(g.level);
    if (
      (spin || [2, 5].includes(g.level)) &&
      g.sites[spin ? 2 : 3].job?.wait >= 3
    )
      offerBonus(spin);
  }
  const messages = {
    ready: tr("Ready to collect!", "可以取样了！"),
    bump: g.riding
      ? tr("Penguin express!", "企鹅快车来了！")
      : tr("Penguin crossing!", "企鹅过马路！"),
    boost: tr("Frenzy!  2× points", "狂热！基础分翻倍"),
    wrong: tr("Follow the yellow marker", "找黄色标记"),
    wait: tr("Still running…", "还在运转…"),
    closer: tr("Move closer", "再靠近一点"),
    score:
      "+" + n + (g.streak > 1 ? "  ×" + g.streak + tr(" streak", " 连击") : ""),
    swap: tr("Rack swap!", "换架成功！"),
  };
  if (k === "perfect") toast(tr("Perfect timing! +35", "时机正好！+35"));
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
        tr(
          "This 3D lab needs WebGL 2. Try a recent browser with hardware acceleration enabled.",
          "请使用支持 WebGL 2 的浏览器，并开启硬件加速。",
        ) +
        "</p>",
      [[tr("Back", "返回"), home]],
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
  $("keys").textContent = tr(
    "WASD  Move    ·    Space  Use    ·    Esc  Pause",
    "WASD 移动　空格 操作　Esc 暂停",
  );
  $("action").textContent = tr("Use", "操作");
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
    toast(
      touch
        ? tr("Push up to drive", "向上推摇杆前进")
        : tr("W forward · A/D turn", "W 前进 · A/D 转向"),
    );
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
  if (k === "KeyV") changeView();
  if (k === "KeyH") {
    g.guide = !g.guide;
    toast(
      g.guide
        ? tr("Route on", "路线开启")
        : tr("No route · +25 per delivery", "关闭路线 · 每次交付 +25"),
    );
  }
});
addEventListener("keyup", (e) => delete keys[e.code]);
addEventListener("blur", pause);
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
  stick = [x / s, z / s];
  $("knob").style.transform =
    "translate(" +
    (x / s) * r.width * 0.27 +
    "px," +
    (z / s) * r.width * 0.27 +
    "px)";
}
pad.onpointerdown = (e) => {
  padId = e.pointerId;
  pad.setPointerCapture(padId);
  movePad(e);
};
pad.onpointermove = movePad;
pad.onlostpointercapture = (e) => {
  if (padId === e.pointerId) clearInput();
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
    near = distance(g, p) < 1.32,
    waiting = p.job?.wait > 0;
  const d = devices();
  let verb =
    i === 0
      ? tr("Pick up", "取样")
      : i === 4
        ? tr("Deliver", "交付")
        : waiting
          ? tr("Wait", "等待")
          : g.carry
            ? tr("Load", "放入")
            : tr("Collect", "取回");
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
      ? tr("10 seconds!", "最后 10 秒！")
      : time <= 5
        ? time
        : ""
    : half && g.clock - g.halfway < 2.1
      ? tr("Halfway!", "时间过半！")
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
      let margin = innerWidth < 680 ? 49 : 74;
      b.style.left = clamp(x, margin, innerWidth - margin) + "px";
      b.style.top =
        clamp(
          y,
          x > innerWidth * 0.32 && x < innerWidth * 0.68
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
  if (!g.started)
    hint =
      g.level === 0
        ? touch
          ? tr("Tap Samples to drive there", "轻点取样台出发")
          : tr("Click Samples or drive with WASD", "点击取样台，或用 WASD 移动")
        : tr(
            [
              "",
              "Spin a second rack during the bath",
              "PXRD reads a crystal’s fingerprint",
              "Dodge the penguin!",
              "Watch for the penguin on wheels!",
              "Chain fast deliveries for bonuses",
            ],
            [
              "",
              "超声时，另一架可以去离心",
              "用粉末衍射读出晶体指纹",
              "小心，别撞上企鹅！",
              "当心！企鹅骑上扫地机器人了",
              "连续交付，拿连击奖励",
            ],
          )[g.level];
  else if (near && !waiting)
    hint = (touch ? tr("Use", "操作") : "Space") + " · " + verb;
  else if (waiting && near)
    hint = tr("Collect on green for +35", "亮绿灯时取样 +35");
  else if (g.boost)
    hint = tr("Frenzy ×2  ", "狂热 ×2  ") + Math.ceil(g.boost) + "s";
  else if (g.level === 1 && !g.fp && !hint)
    hint = tr("Try robot view for a 2× boost", "试试机器人视角，触发双倍积分");
  html("hint", hint);
  html(
    "view",
    icon("eye") +
      (touch ? "" : "V · ") +
      (g.fp ? tr("Map", "地图") : tr("Robot", "机器人")),
  );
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
