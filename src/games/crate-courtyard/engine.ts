import { coord, firstOnRoute, step, type Table } from "../local/table.ts";
export const maps = [
  ["######", "# .  #", "# $  #", "#  @ #", "######"],
  ["#######", "# ... #", "# $ $ #", "#  $  #", "#  @  #", "#######"],
  ["########", "#..# ..#", "#$$# $$#", "#      #", "#  @   #", "########"],
];
type Market = {
  preset: number;
  keeper: number;
  crates: number[];
  pushes: number;
};
const dirs: Record<string, number[]> = {
  Up: [0, -1],
  Down: [0, 1],
  Left: [-1, 0],
  Right: [1, 0],
};
const goals = (s: Market) =>
  s.crates.filter((i) => maps[s.preset].join("")[i] === ".").length;
function walk(s: Market, a: string): Market | null {
  if (!Object.hasOwn(dirs, a)) return null;
  const map = maps[s.preset],
    w = map[0].length,
    [dx, dy] = dirs[a],
    floor = map.join("");
  const adj = step(s.keeper, dx, dy, w, map.length);
  if (adj < 0 || floor[adj] === "#") return null;
  const index = s.crates.indexOf(adj);
  if (index < 0) return { ...s, keeper: adj };
  const dest = step(adj, dx, dy, w, map.length);
  if (dest < 0 || floor[dest] === "#" || s.crates.includes(dest)) return null;
  const crates = [...s.crates];
  crates[index] = dest;
  return { ...s, keeper: adj, crates, pushes: s.pushes + 1 };
}
export const market: Table<Market> = {
  undo: true,
  pushCount: (s) => s.pushes,
  start(o) {
    const floor = maps[o.preset].join("");
    return {
      preset: o.preset,
      keeper: floor.indexOf("@"),
      crates: [...floor].flatMap((c, i) => (c === "$" ? [i] : [])),
      pushes: 0,
    };
  },
  move: walk,
  key(k) {
    return (
      {
        ArrowUp: "Up",
        w: "Up",
        ArrowDown: "Down",
        s: "Down",
        ArrowLeft: "Left",
        a: "Left",
        ArrowRight: "Right",
        d: "Right",
      } as Record<string, string>
    )[k];
  },
  hint(s) {
    const a = firstOnRoute(
      s,
      (p) => p.keeper + ":" + [...p.crates].sort((a, b) => a - b),
      (p) => goals(p) === p.crates.length,
      (p) =>
        Object.keys(dirs).flatMap((a) => {
          const n = walk(p, a);
          return n ? [[a, n]] : [];
        }),
      80000,
    );
    return a
      ? "Move " + a.toLowerCase()
      : "No route found from here. Undo a push.";
  },
  view(s) {
    const map = maps[s.preset],
      w = map[0].length,
      floor = map.join(""),
      count = goals(s);
    const corner = s.crates.some(
      (i) =>
        floor[i] !== "." &&
        (floor[i - 1] === "#" || floor[i + 1] === "#") &&
        (floor[i - w] === "#" || floor[i + w] === "#"),
    );
    return {
      cols: w,
      status:
        count +
        " / " +
        s.crates.length +
        " delivered" +
        (corner ? " · Crate in a corner" : ""),
      result: count === s.crates.length ? "Delivery complete" : "",
      cells: [...floor].map((c, i) => {
        const crate = s.crates.includes(i),
          player = i === s.keeper;
        return {
          text: player
            ? "♟"
            : crate
              ? c === "."
                ? "✓"
                : "✤"
              : c === "."
                ? "◎"
                : "",
          kind: player
            ? "keeper"
            : crate
              ? "crate"
              : c === "#"
                ? "wall"
                : "floor",
          label:
            coord(i, w) +
            " " +
            (player
              ? "keeper"
              : crate
                ? "crate"
                : c === "#"
                  ? "wall"
                  : c === "."
                    ? "target"
                    : "floor"),
        };
      }),
      tools: Object.keys(dirs).map((action, i) => ({
        label: ["↑ Up", "↓ Down", "← Left", "→ Right"][i],
        action,
      })),
    };
  },
};
