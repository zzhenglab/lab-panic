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
