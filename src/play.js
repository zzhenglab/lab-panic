export const rounds = [
  { time: 45, goal: 2, orders: [[1]] },
  { time: 50, goal: 3, orders: [[1], [2]] },
  { time: 55, goal: 3, orders: [[1, 3], [3]] },
  { time: 60, goal: 4, orders: [[2, 1], [1], [2]] },
  { time: 70, goal: 4, orders: [[1, 2], [2, 3], [3]] },
  { time: 75, goal: 5, orders: [[2, 1, 3], [1, 3], [2], [3]] },
];
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
export function layout(g) {
  const prior = g.sites;
  const oldX = g.X,
    oldZ = g.Z;
  const tall = innerHeight > innerWidth * 1.08;
  g.X = tall ? 4 : 7;
  g.Z = tall ? 6 : 5;
  let side = g.X - 0.74,
    end = g.Z - 0.74;
  let points = [
    [-side, tall ? 1.65 : 0, 1],
    [-(tall ? 1.22 : 2.2), -end, 0],
    [tall ? 1.22 : 2.2, -end, 0],
    [side, 0, -1],
    [tall ? 0.6 : 1.4, end, 2],
  ];
  if (g.level === 3 || g.level === 5)
    [points[1], points[2]] = [points[2], points[1]];
  if (g.level >= 4) [points[0], points[3]] = [points[3], points[0]];
  g.sites = points.map(([x, z, q], i) => {
    let angle = (q * Math.PI) / 2;
    return {
      x,
      z,
      angle,
      ax: x + Math.sin(angle) * 1.52,
      az: z + Math.cos(angle) * 1.52,
      job: g.sites?.[i]?.job || null,
    };
  });
  if (prior && oldX !== g.X) {
    const dock = prior.findIndex((site) => distance(g, site) <= 1.32);
    if (dock !== -1 && !g.dest) {
      g.x += g.sites[dock].ax - prior[dock].ax;
      g.z += g.sites[dock].az - prior[dock].az;
    } else {
      g.x *= (g.X - 2) / (oldX - 2);
      g.z *= (g.Z - 2) / (oldZ - 2);
      if (g.dest && g.dest.i == null) {
        g.dest.x *= (g.X - 2) / (oldX - 2);
        g.dest.z *= (g.Z - 2) / (oldZ - 2);
      }
    }
    g.vx = g.vz = 0;
  }
  g.x = clamp(g.x, 2 - g.X, g.X - 2);
  g.z = clamp(g.z, 2 - g.Z, g.Z - 2);
  if (g.dest?.i != null) go(g, g.dest.i);
  patrol(g, 0);
}

function patrol(g, dt) {
  // Two straight aisles joined by semicircles. Measure the route in floor units.
  const r = 1.32,
    straight = 2 * (g.X - 2.24 - r);
  const half = straight + Math.PI * r;
  const speed = g.riding ? (g.level === 5 ? 3.65 : 3.1) : 1.4;
  if (dt) {
    const x = g.x - g.px,
      z = g.z - g.pz;
    const ahead = x * Math.sin(g.heading) + z * Math.cos(g.heading);
    const gap = Math.hypot(x, z) - (g.riding ? 1.08 : 0.87);
    const lateral = Math.abs(x * Math.cos(g.heading) - z * Math.sin(g.heading));
    const yieldToPlayer =
      ahead > 0 && lateral < 1.13 && Math.hypot(g.vx, g.vz) < 0.45;
    const limit = yieldToPlayer ? clamp(gap * 6, 0, speed) : speed;
    g.pace = Math.min(limit, g.pace + dt * speed * 4);
  }
  const distance = dt * g.pace;
  g.travel += distance;
  g.lap = (g.lap + distance / (2 * half)) % 1;
  const d = (g.lap * 2 * half + straight * 0.5) % (2 * half);
  const side = d < half ? 1 : -1;
  const along = d % half;
  const turn = Math.max(0, along - straight) / r;
  g.px = side * (straight / 2 - Math.min(along, straight) - r * Math.sin(turn));
  g.pz = side * r * Math.cos(turn);
  g.heading = (side * -Math.PI) / 2 - turn;
  g.bank = Math.sin(turn);
}
export function newGame(level, touch, signal) {
  let g = {
    level,
    touch,
    signal,
    ...rounds[level],
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    riding: level >= 4,
    travel: 0,
    pace: 0,
    lap: 0,
    touching: false,
    yaw: 0,
    carry: null,
    taken: 0,
    done: 0,
    score: 0,
    fp: false,
    guide: true,
    charge: 0,
    boost: 0,
    started: false,
    clock: 0,
    streak: 0,
    last: -100,
    bump: 0,
  };
  g.active = [0, ...new Set(g.orders.flat()), 4];
  layout(g);
  return g;
}
export function target(g) {
  if (g.carry) return g.carry.path[0] ?? 4;
  const jobs = g.sites.map((s, i) => (s.job ? i : -1)).filter((i) => i >= 0);
  const free = jobs.filter((i) => g.sites[i].job.wait <= 0);
  if (free.length)
    return free.sort(
      (a, b) => g.sites[a].job.path.length - g.sites[b].job.path.length,
    )[0];
  if (g.taken < g.goal && jobs.length < (g.level ? 2 : 1)) return 0;
  return jobs.sort((a, b) => g.sites[a].job.wait - g.sites[b].job.wait)[0] ?? 4;
}
export const distance = (g, s) => Math.hypot(g.x - s.ax, g.z - s.az);
export function nearbyAction(g, primary = target(g)) {
  if (g.carry || distance(g, g.sites[primary]) <= 1.32) return primary;
  const ready = g.sites.findIndex(
    (s) => s.job?.wait <= 0 && distance(g, s) <= 1.32,
  );
  if (ready >= 0) return ready;
  if (
    g.taken < g.goal &&
    g.taken - g.done < (g.level ? 2 : 1) &&
    distance(g, g.sites[0]) <= 1.32
  )
    return 0;
  return primary;
}
export function act(g, i = nearbyAction(g)) {
  const s = g.sites[i];
  if (distance(g, s) > 1.32) {
    g.signal("closer");
    return;
  }
  let perfect = s.job && s.job.wait <= 0 && s.job.wait > -1.35;
  let reward = () => {
    if (perfect) {
      g.score += 35;
      g.signal("perfect");
    } else g.signal("pick");
  };
  if (
    i === 0 &&
    !g.carry &&
    g.taken < g.goal &&
    g.taken - g.done < (g.level ? 2 : 1)
  ) {
    g.carry = { path: [...g.orders[g.taken % g.orders.length]], wait: 0 };
    g.taken++;
    g.signal("pick");
  } else if (i === 4 && g.carry?.path.length === 0) {
    g.streak = g.clock - g.last < 11 ? g.streak + 1 : 1;
    g.last = g.clock;
    const pts =
      (g.boost > 0 ? 200 : 100) + (g.streak - 1) * 25 + (g.guide ? 0 : 25);
    g.score += pts;
    g.carry = null;
    g.done++;
    g.signal("score", pts);
  } else if (i > 0 && i < 4) {
    if (!g.carry && s.job && s.job.wait <= 0) {
      g.carry = s.job;
      s.job = null;
      reward();
    } else if (g.carry?.path[0] === i && !s.job) {
      g.carry.path.shift();
      g.carry.wait = g.carry.duration = [0, 2.6, 3.5, 3][i];
      s.job = g.carry;
      g.carry = null;
      g.signal("start");
    } else if (s.job && g.carry && g.carry.path[0] === i && s.job.wait <= 0) {
      let temp = s.job;
      g.carry.path.shift();
      g.carry.wait = g.carry.duration = [0, 2.6, 3.5, 3][i];
      s.job = g.carry;
      g.carry = temp;
      g.signal("swap");
    } else g.signal(s.job ? "wait" : "wrong");
  } else g.signal("wrong");
}
export function go(g, i) {
  const p = g.sites[i];
  g.dest = { x: p.ax, z: p.az, i };
  g.started = true;
}
export function tick(g, dt, dx, dz) {
  const manual = Math.hypot(dx, dz);
  if (manual > 0.08) {
    g.dest = null;
    g.started = true;
  }
  if (!g.started) return;
  g.clock += dt;
  g.time = Math.max(0, g.time - dt);
  g.boost = Math.max(0, g.boost - dt);
  g.sites.forEach((s) => {
    if (s.job) {
      let was = s.job.wait;
      s.job.wait -= dt;
      if (was > 0 && s.job.wait <= 0) g.signal("ready");
    }
  });
  if (g.dest) {
    let a = g.dest.x - g.x,
      b = g.dest.z - g.z,
      len = Math.hypot(a, b);
    if (len < 0.21) {
      let i = g.dest.i;
      g.dest = null;
      g.vx = g.vz = 0;
      if (i != null) {
        g.yaw = g.sites[i].angle + Math.PI;
        act(g, i);
      }
      dx = dz = 0;
    } else {
      dx = a / len;
      dz = b / len;
      g.yaw = Math.atan2(dx, dz);
    }
  } else if (g.fp) {
    g.yaw -= dx * 3.35 * dt;
    dx = -dz * Math.sin(g.yaw);
    dz = -dz * Math.cos(g.yaw);
  } else if (manual > 0.08) {
    let r = Math.atan2(dx, dz) - g.yaw;
    g.yaw += Math.atan2(Math.sin(r), Math.cos(r)) * (1 - Math.exp(-dt * 19));
  }
  let speed = (g.boost ? 6.95 : 4.8) / Math.max(1, Math.hypot(dx, dz));
  if (g.bump > 0) {
    g.bump -= dt;
    speed *= 0.5;
  }
  let u = 1 - Math.exp(-dt * 23);
  g.vx += (dx * speed - g.vx) * u;
  g.vz += (dz * speed - g.vz) * u;
  let a = g.x,
    b = g.z;
  g.x = clamp(g.x + g.vx * dt, 2 - g.X, g.X - 2);
  g.z = clamp(g.z + g.vz * dt, 2 - g.Z, g.Z - 2);
  if (g.fp && !g.boost && Math.hypot(g.x - a, g.z - b) > dt * 0.85) {
    g.charge += dt;
    if (g.charge >= 2.5) {
      g.charge = 0;
      g.boost = 5;
      g.signal("boost");
    }
  }
  if (
    g.boost &&
    !g.dest &&
    manual < 0.08 &&
    target(g) === 0 &&
    distance(g, g.sites[0]) < 1
  )
    act(g, 0);
  patrol(g, dt);
  if (g.level >= 3) {
    const gap = Math.hypot(g.x - g.px, g.z - g.pz);
    const reach = g.riding ? 1.02 : 0.8;
    if (gap > reach + 0.12) g.touching = false;
    if (!g.touching && gap < reach) {
      g.touching = true;
      if (g.bump <= 0) {
        g.bump = g.riding ? 0.8 : 1.1;
        g.signal("bump");
      }
    }
  }
}
