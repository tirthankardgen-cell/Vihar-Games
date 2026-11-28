import { range, shuffle, type Options, type Table } from "../local/table.ts";
export type Ball = { id: number; x: number; y: number };
export const pockets = [
  [0, 0],
  [300, 0],
  [600, 0],
  [0, 300],
  [300, 300],
  [600, 300],
];
export type Shot = {
  balls: Ball[];
  potted: { id: number; pocket: number }[];
  first: number;
  cushions: number[];
  frames: Ball[][];
};
export type Pool = {
  balls: Ball[];
  frames: Ball[][];
  actor: number;
  groups: number[];
  opening: boolean;
  hand: boolean;
  choice: boolean;
  shot: number;
  message: string;
  result: string;
  seed: number;
};
const radius = 7;
const group = (id: number) => (id === 8 || id === 0 ? 0 : id <= 7 ? 1 : 2);
export function rack(seed: number): Ball[] {
  const rest = shuffle(
      range(15)
        .map((i) => i + 1)
        .filter((i) => i !== 8),
      seed,
    ),
    solid = rest.find((i) => i < 8)!,
    stripe = rest.find((i) => i > 8)!;
  const fill = rest.filter((i) => i !== solid && i !== stripe);
  const balls: Ball[] = [{ id: 0, x: 135, y: 150 }];
  for (let row = 0; row < 5; row++)
    for (let col = 0; col <= row; col++)
      balls.push({
        id:
          row === 2 && col === 1
            ? 8
            : row === 4 && col === 0
              ? solid
              : row === 4 && col === 4
                ? stripe
                : fill.pop()!,
        x: 420 + row * 12.3,
        y: 150 + (col - row / 2) * 14.2,
      });
  return balls;
}
function free(balls: Ball[], x: number, y: number) {
  return (
    x >= 10 &&
    x <= 590 &&
    y >= 10 &&
    y <= 290 &&
    pockets.every(([px, py]) => Math.hypot(x - px, y - py) > 13) &&
    balls.every((b) => Math.hypot(b.x - x, b.y - y) >= 2 * radius)
  );
}
function spot(balls: Ball[], id: number, ideal: number) {
  for (let d = 0; d < 600; d += 15)
    for (const x of [ideal + d, ideal - d])
      for (const y of [150, 165, 135, 180, 120, 195, 105])
        if (free(balls, x, y)) return [...balls, { id, x, y }];
  return balls;
}
export function simulate(balls: Ball[], angle: number, power: number): Shot {
  const live = balls.map((b) => ({
    ...b,
    vx: b.id === 0 ? Math.cos(angle) * power : 0,
    vy: b.id === 0 ? Math.sin(angle) * power : 0,
  }));
  const potted: Shot["potted"] = [],
    cushions = new Set<number>(),
    frames: Ball[][] = [balls];
  let first = -1;
  const snapshot = () => live.map(({ id, x, y }) => ({ id, x, y }));
  for (let tick = 0; tick < 2200; tick++) {
    const hits: { id: number; pocket: number }[] = [];
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i];
      b.x += b.vx / 240;
      b.y += b.vy / 240;
      const pocket = pockets.findIndex(
        ([x, y]) => Math.hypot(x - b.x, y - b.y) < 13,
      );
      if (pocket >= 0) {
        hits.push({ id: b.id, pocket });
        live.splice(i, 1);
        continue;
      }
      if (b.x < radius || b.x > 600 - radius) {
        b.x = Math.max(radius, Math.min(600 - radius, b.x));
        b.vx *= -0.87;
        if (first >= 0) cushions.add(b.id);
      }
      if (b.y < radius || b.y > 300 - radius) {
        b.y = Math.max(radius, Math.min(300 - radius, b.y));
        b.vy *= -0.87;
        if (first >= 0) cushions.add(b.id);
      }
      const speed = Math.hypot(b.vx, b.vy),
        ratio = speed > 0 ? Math.max(0, 1 - 0.57 / speed) : 0;
      b.vx *= ratio;
      b.vy *= ratio;
    }
    potted.push(...hits.sort((a, b) => a.id - b.id));
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i],
          b = live[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          dist = Math.hypot(dx, dy);
        if (dist >= 2 * radius || dist < 0.00001) continue;
        const nx = dx / dist,
          ny = dy / dist,
          overlap = (2 * radius - dist) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const impulse = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (impulse <= 0) continue;
        if (first < 0 && (a.id === 0 || b.id === 0)) first = a.id || b.id;
        a.vx -= 0.98 * impulse * nx;
        a.vy -= 0.98 * impulse * ny;
        b.vx += 0.98 * impulse * nx;
        b.vy += 0.98 * impulse * ny;
      }
    if (tick % 6 === 0) frames.push(snapshot());
    if (live.every((b) => !b.vx && !b.vy)) break;
  }
  return { balls: snapshot(), frames, potted, first, cushions: [...cushions] };
}
export function settle(
  s: Pool,
  q: Shot,
  call: number,
  practice: boolean,
): Pool {
  const ids = q.potted.map((p) => p.id),
    scratch = ids.includes(0),
    eight = q.potted.find((p) => p.id === 8);
  const own = s.groups[s.actor],
    closed = own !== 0 && !s.balls.some((b) => group(b.id) === own);
  const badFirst =
    q.first < 0 ||
    (!s.opening &&
      (closed ? q.first !== 8 : own ? group(q.first) !== own : q.first === 8));
  const foul = scratch || badFirst || (!q.cushions.length && !ids.length),
    illegalBreak =
      s.opening && !ids.some(Boolean) && q.cushions.filter(Boolean).length < 4;
  let balls = q.balls;
  if (scratch) balls = spot(balls, 0, 135);
  if (eight && (s.opening || practice)) balls = spot(balls, 8, 420);
  const next = {
    ...s,
    balls,
    frames: q.frames,
    groups: [...s.groups],
    shot: s.shot + 1,
    opening: false,
    choice: false,
    hand: false,
    message: "",
    result: "",
  };
  if (practice) {
    next.message = ids.length ? "Pocketed " + ids.join(", ") : "Table settled";
    next.hand = scratch;
    if (!balls.some((b) => b.id !== 0 && b.id !== 8))
      next.result = "Practice table cleared";
    return next;
  }
  if (eight && !s.opening) {
    const win = closed && !foul && call === eight.pocket;
    next.result =
      "Player " +
      ((win ? s.actor : 1 - s.actor) + 1) +
      (win ? " wins · called 8-ball" : " wins · illegal 8-ball");
    return next;
  }
  if (illegalBreak || foul) {
    next.actor = 1 - s.actor;
    next.hand = true;
    next.choice = illegalBreak;
    next.message = illegalBreak
      ? "Illegal break · accept or re-rack"
      : scratch
        ? "Scratch · ball in hand"
        : badFirst
          ? "Wrong first contact · ball in hand"
          : "No cushion or pocket · ball in hand";
    return next;
  }
  if (!s.opening && !own) {
    const first = q.potted.find((p) => group(p.id));
    if (first) {
      next.groups[s.actor] = group(first.id);
      next.groups[1 - s.actor] = 3 - group(first.id);
    }
  }
  const keep = s.opening
    ? ids.some(Boolean)
    : ids.some((id) => group(id) === next.groups[s.actor]);
  next.actor = keep ? s.actor : 1 - s.actor;
  next.message =
    (ids.length ? "Pocketed " + ids.join(", ") : "No pocket") +
    (keep ? " · shoot again" : " · turn passes");
  return next;
}
const initial = (seed: number): Pool => ({
  balls: rack(seed),
  frames: [],
  actor: 0,
  groups: [0, 0],
  opening: true,
  hand: true,
  choice: false,
  shot: 0,
  message: "Place the cue behind the head string, then break",
  result: "",
  seed,
});
export const pool: Table<Pool> = {
  start: (o) => initial(o.seed),
  move(s, a, o) {
    if (s.result) return null;
    if (s.choice) {
      if (a === "rack") return { ...initial(s.seed + 1), actor: s.actor };
      return a === "accept" ? { ...s, choice: false } : null;
    }
    const [verb, ...raw] = a.split(":"),
      [x, y, pocket] = raw.map(Number);
    if (
      verb === "place" &&
      s.hand &&
      (!s.opening || x <= 150) &&
      free(
        s.balls.filter((b) => b.id),
        x,
        y,
      )
    )
      return {
        ...s,
        balls: s.balls.map((b) => (b.id ? b : { id: 0, x, y })),
        frames: [],
      };
    if (
      verb !== "shoot" ||
      !Number.isFinite(x) ||
      Math.abs(x) > 2 * Math.PI ||
      !Number.isInteger(y) ||
      y < 100 ||
      y > 1000 ||
      !Number.isInteger(pocket) ||
      pocket < -1 ||
      pocket > 5
    )
      return null;
    if (
      o.mode !== "practice" &&
      !s.opening &&
      s.groups[s.actor] &&
      !s.balls.some((b) => group(b.id) === s.groups[s.actor]) &&
      pocket < 0
    )
      return null;
    return settle(s, simulate(s.balls, x, y), pocket, o.mode === "practice");
  },
  bot(s, o: Options) {
    if (s.choice) return "rack";
    const cue = s.balls.find((b) => !b.id)!,
      own = s.groups[s.actor];
    const targets = s.balls.filter(
      (b) => group(b.id) !== 0 && (!own || group(b.id) === own),
    );
    if (!targets.length) targets.push(s.balls.find((b) => b.id === 8)!);
    const lines = targets
      .flatMap((b) =>
        pockets.map(([x, y], p) => {
          const d = Math.hypot(b.x - x, b.y - y),
            gx = b.x + ((b.x - x) * 14) / d,
            gy = b.y + ((b.y - y) * 14) / d;
          const cost = Math.hypot(cue.x - gx, cue.y - gy) + d;
          return { angle: Math.atan2(gy - cue.y, gx - cue.x), cost, p };
        }),
      )
      .sort((a, b) => a.cost - b.cost);
    const best = lines[0];
    return [
      "shoot",
      s.opening
        ? 0
        : best.angle + (Math.random() - 0.5) * [0.13, 0.035, 0.006][o.preset],
      s.opening ? 950 : 680,
      best.p,
    ].join(":");
  },
  view(s) {
    return {
      cols: 1,
      cells: [],
      status:
        s.message +
        (s.groups[s.actor]
          ? " · " + (s.groups[s.actor] === 1 ? "Solids" : "Stripes")
          : ""),
      actor: s.actor,
      result: s.result,
      tools: s.choice
        ? [
            { label: "Accept table", action: "accept" },
            { label: "Re-rack", action: "rack" },
          ]
        : [],
    };
  },
};
