import assert from "node:assert/strict";
import {
  newGame,
  go,
  tick,
  target,
  act,
  distance,
  layout,
  rounds,
} from "./src/play.js";
for (let portrait of [false, true])
  for (let i = 0; i < rounds.length; i++)
    for (let fps of [20, 60, 120]) {
      globalThis.innerWidth = portrait ? 390 : 1280;
      globalThis.innerHeight = portrait ? 844 : 720;
      let g = newGame(i, portrait, () => {});
      tick(g, 1 / 60, 0, 0);
      assert.equal(g.time, g.roundTime ?? rounds[i].time);
      let rotated = false;
      for (
        let frame = 0;
        frame < fps * 90 && g.done < g.goal && g.time > 0;
        frame++
      ) {
        if (fps === 120 && g.clock > 3 && !rotated) {
          rotated = true;
          globalThis.innerWidth = portrait ? 1200 : 390;
          layout(g);
        }
        const i = target(g);
        if (
          !g.dest &&
          !(g.sites[i].job?.wait > 0 && distance(g, g.sites[i]) < 0.2)
        )
          go(g, i);
        tick(g, 1 / fps, 0, 0);
        assert(g.taken >= g.done && g.taken <= g.goal);
        assert.equal(
          g.taken,
          g.done + Number(!!g.carry) + g.sites.filter((s) => s.job).length,
        );
      }
      if (fps === 60)
        console.log(
          portrait ? "portrait" : "landscape",
          i + 1,
          g.score,
          g.clock.toFixed(2),
        );
      assert.equal(g.done, g.goal);
    }
let g = newGame(0, false, () => {});
g.fp = true;
for (let f = 0; f < 200; f++) tick(g, 1 / 60, 0, f % 40 < 20 ? 1 : -1);
assert(g.boost > 0);
act(g, 4);
assert.equal(g.done, 0);
console.log("All route, inventory, resize and boost checks passed");
for (const [w, h] of [
  [390, 844],
  [1200, 720],
]) {
  globalThis.innerWidth = w;
  globalThis.innerHeight = h;
  for (const level of [3, 4, 5]) {
    let bumps = 0;
    const p = newGame(level, false, (k) => {
      if (k === "bump") bumps++;
    });
    const speed = [1.4, 3.1, 3.65][level - 3];
    assert.equal(p.riding, level > 3);
    p.started = true;
    for (let f = 0; f < 1200; f++) {
      const { px, pz, heading } = p;
      tick(p, 1 / 60, 0, 0);
      const dx = p.px - px,
        dz = p.pz - pz;
      const dist = Math.hypot(dx, dz);
      assert(dist <= speed / 60 + 1e-6);
      if (f > 16) assert(dist > (speed / 60) * 0.999);
      assert(dx * Math.sin(heading) + dz * Math.cos(heading) > dist * 0.999);
      assert(Math.abs(p.px) < p.X - 2 && Math.abs(p.pz) < p.Z - 2);
    }
    p.x = 0;
    p.z = 1.32;
    for (let f = 0; f < 1350; f++) tick(p, 1 / 60, 0, 0);
    assert(p.pace < 0.01);
    assert(Math.hypot(p.px - p.x, p.pz - p.z) > (p.riding ? 1.02 : 0.8));
    p.x = p.px;
    p.z = p.pz;
    for (let f = 0; f < 120; f++) {
      tick(p, 1 / 60, 0, 0);
      p.x = p.px;
      p.z = p.pz;
    }
    assert.equal(bumps, 1);
    p.x = p.z = 0;
    for (let f = 0; f < 60; f++) tick(p, 1 / 60, 0, 0);
    assert.equal(p.pace, speed);
  }
}
console.log("Penguin heading, speed, yielding and contact checks passed");

import { learner } from "./src/reward.js";
for (let seed = 1; seed <= 200; seed++) {
  let state = seed;
  const policy = learner(
    () => ((state = Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296,
  );
  const train = policy.sequence();
  for (const symbol of train) {
    const action = policy.choose(symbol);
    policy.teach(symbol, action, policy.task[symbol] === action ? 1 : -1);
  }
  const test = policy.sequence();
  assert.notDeepEqual(train, test);
  for (const symbol of test)
    assert.equal(policy.choose(symbol), policy.task[symbol]);
}
const misled = learner(() => 0);
const wrong = (misled.task[0] + 1) % 3;
misled.teach(0, wrong, 1);
assert.equal(misled.choose(0), wrong);
misled.teach(0, wrong, -1);
misled.teach(0, wrong, -1);
assert.notEqual(misled.choose(0), wrong);
console.log(
  "Rewards change the policy and correct training passes 200 shuffled tests",
);

const twoReady = newGame(1, false, () => {});
twoReady.taken = 2;
for (const i of [1, 2]) twoReady.sites[i].job = { path: [], wait: -1 };
const other = target(twoReady) === 1 ? 2 : 1;
twoReady.x = twoReady.sites[other].ax;
twoReady.z = twoReady.sites[other].az;
act(twoReady);
assert.equal(twoReady.sites[other].job, null);
assert.equal(twoReady.score, 35);
go(twoReady, 4);
globalThis.innerWidth = 390;
globalThis.innerHeight = 844;
layout(twoReady);
assert.equal(twoReady.dest.i, 4);
assert.equal(twoReady.dest.x, twoReady.sites[4].ax);
console.log("Nearby collection and route retention passed");
