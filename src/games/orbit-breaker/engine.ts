export const charts = [
  ["01111110", "00111100"],
  ["11022011", "01111110", "00100100"],
  ["12100121", "01122110", "11000011"],
  ["21122112", "01211210", "11100111", "01000010"],
  ["22211222", "11022011", "01211210", "10100101"],
];
export type Orbit = {
  stage: number;
  practice: boolean;
  lives: number;
  score: number;
  paddle: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tiles: number[];
  phase: "ready" | "flight" | "won" | "lost";
};
export const tileRect = (i: number) => ({
  x: 68 + (i % 8) * 84,
  y: 74 + Math.floor(i / 8) * 33,
  w: 76,
  h: 23,
});
export const speed = (s: Orbit) =>
  (s.practice ? 220 : 300) + (s.stage - 1) * (s.practice ? 15 : 20);
const layout = (stage: number) => [...charts[stage - 1].join("")].map(Number);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export function startOrbit(practice: boolean): Orbit {
  return {
    stage: 1,
    practice,
    lives: 3,
    score: 0,
    paddle: 400,
    x: 400,
    y: 546,
    vx: 0,
    vy: 0,
    tiles: layout(1),
    phase: "ready",
  };
}
export function launch(s: Orbit): Orbit {
  if (s.phase !== "ready") return s;
  const angle = (25 * Math.PI) / 180;
  return {
    ...s,
    phase: "flight",
    vx: speed(s) * Math.sin(angle),
    vy: -speed(s) * Math.cos(angle),
  };
}
type Contact = { t: number; nx: number; ny: number; id: number };
function rectHit(
  s: Orbit,
  rect: { x: number; y: number; w: number; h: number },
  dt: number,
  id: number,
): Contact[] {
  const hits: Contact[] = [],
    { x, y, w, h } = rect;
  const add = (t: number, nx: number, ny: number) => {
    if (t >= -1e-8 && t <= dt + 1e-8)
      hits.push({ t: Math.max(0, t), nx, ny, id });
  };
  for (const [edge, normal] of [
    [x - 8, -1],
    [x + w + 8, 1],
  ]) {
    if (s.vx * normal >= 0) continue;
    const t = (edge - s.x) / s.vx,
      cy = s.y + t * s.vy;
    if (cy >= y && cy <= y + h) add(t, normal, 0);
  }
  for (const [edge, normal] of [
    [y - 8, -1],
    [y + h + 8, 1],
  ]) {
    if (s.vy * normal >= 0 || (id === -2 && normal === 1)) continue;
    const t = (edge - s.y) / s.vy,
      cx = s.x + t * s.vx;
    if (cx >= x && cx <= x + w) add(t, 0, normal);
  }
  for (const [cx, sx] of [
    [x, -1],
    [x + w, 1],
  ])
    for (const [cy, sy] of [
      [y, -1],
      [y + h, 1],
    ]) {
      if (id === -2 && sy === 1) continue;
      const dx = s.x - cx,
        dy = s.y - cy,
        a = s.vx * s.vx + s.vy * s.vy,
        b = dx * s.vx + dy * s.vy,
        disc = b * b - a * (dx * dx + dy * dy - 64);
      if (b >= 0 || disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / a,
        nx = (dx + t * s.vx) / 8,
        ny = (dy + t * s.vy) / 8;
      if (nx * sx >= 0 && ny * sy >= 0) add(t, nx, ny);
    }
  return hits;
}
export function tick(state: Orbit, target: number, dt = 1 / 120): Orbit {
  if (state.phase === "won" || state.phase === "lost") return state;
  const paddle = clamp(
    state.paddle + clamp(target - state.paddle, -600 * dt, 600 * dt),
    68,
    732,
  );
  const s = { ...state, paddle };
  if (s.phase === "ready") return { ...s, x: paddle };
  for (let count = 0; dt > 1e-8 && count < 6; count++) {
    const hits: Contact[] = [];
    for (const [distance, velocity, nx, ny] of [
      [28 - s.x, s.vx, 1, 0],
      [772 - s.x, s.vx, -1, 0],
      [48 - s.y, s.vy, 0, 1],
    ]) {
      if (velocity * (nx || ny) >= 0) continue;
      const t = distance / velocity;
      if (t >= -1e-8 && t <= dt)
        hits.push({ t: Math.max(0, t), nx, ny, id: -1 });
    }
    s.tiles.forEach((v, i) => {
      if (v) hits.push(...rectHit(s, tileRect(i), dt, i));
    });
    hits.push(...rectHit(s, { x: paddle - 48, y: 554, w: 96, h: 12 }, dt, -2));
    const first = hits.sort((a, b) => a.t - b.t)[0],
      elapsed = first ? first.t : dt;
    s.x += s.vx * elapsed;
    s.y += s.vy * elapsed;
    dt -= elapsed;
    if (s.y > 608) {
      s.lives--;
      return {
        ...s,
        x: paddle,
        y: 546,
        vx: 0,
        vy: 0,
        phase: s.lives ? "ready" : "lost",
      };
    }
    if (!first) break;
    const contacts = hits.filter((h) => Math.abs(h.t - first.t) < 1e-7),
      tiles = new Set(contacts.flatMap((h) => (h.id >= 0 ? [h.id] : [])));
    if (tiles.size) {
      s.tiles = [...s.tiles];
      tiles.forEach((i) => {
        s.tiles[i]--;
        s.score += 50;
      });
      if (!s.tiles.some(Boolean)) {
        s.score += 200;
        if (s.stage === 5) return { ...s, phase: "won" };
        return {
          ...s,
          stage: s.stage + 1,
          tiles: layout(s.stage + 1),
          x: paddle,
          y: 546,
          vx: 0,
          vy: 0,
          phase: "ready",
        };
      }
    }
    if (contacts.some((h) => h.id === -2 && h.ny < 0) && s.vy > 0) {
      const angle = (clamp((s.x - paddle) / 48, -1, 1) * Math.PI) / 3;
      s.vx = speed(s) * Math.sin(angle);
      s.vy = -speed(s) * Math.cos(angle);
    } else if (
      contacts.some((h) => Math.abs(h.nx) > 0.999) &&
      contacts.some((h) => Math.abs(h.ny) > 0.999)
    ) {
      s.vx *= -1;
      s.vy *= -1;
    } else {
      const dot = s.vx * first.nx + s.vy * first.ny;
      s.vx -= 2 * dot * first.nx;
      s.vy -= 2 * dot * first.ny;
    }
    s.x += s.vx * 1e-7;
    s.y += s.vy * 1e-7;
  }
  return s;
}
export function validOrbit(value: unknown): value is Orbit {
  if (!value || typeof value !== "object") return false;
  const s = value as Orbit;
  if (
    typeof s.practice !== "boolean" ||
    !Number.isInteger(s.stage) ||
    s.stage < 1 ||
    s.stage > 5 ||
    !Number.isInteger(s.lives) ||
    s.lives < 0 ||
    s.lives > 3
  )
    return false;
  const chart = layout(s.stage);
  if (
    !Array.isArray(s.tiles) ||
    s.tiles.length !== chart.length ||
    !s.tiles.every((v, i) => Number.isInteger(v) && v >= 0 && v <= chart[i])
  )
    return false;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0),
    won = s.phase === "won";
  const prior = charts
    .slice(0, s.stage - 1)
    .reduce((points, _, i) => points + sum(layout(i + 1)) * 50 + 200, 0);
  const expected = prior + (sum(chart) - sum(s.tiles)) * 50 + (won ? 200 : 0);
  return (
    s.score === expected &&
    ["ready", "flight", "won", "lost"].includes(s.phase) &&
    (won ? s.stage === 5 && !s.tiles.some(Boolean) : s.tiles.some(Boolean)) &&
    (s.phase === "lost") === (s.lives === 0) &&
    [s.x, s.y, s.vx, s.vy, s.paddle].every(Number.isFinite) &&
    s.paddle >= 68 &&
    s.paddle <= 732 &&
    s.x >= 27.99 &&
    s.x <= 772.01 &&
    s.y >= 47.99 &&
    s.y <= 608.01 &&
    (s.phase === "flight"
      ? Math.abs(Math.hypot(s.vx, s.vy) - speed(s)) < 0.01
      : s.phase !== "ready" ||
        (s.x === s.paddle && s.y === 546 && s.vx === 0 && s.vy === 0))
  );
}
