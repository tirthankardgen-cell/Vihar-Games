import { range, type Table } from "../local/table.ts";
const sizes = [5, 7, 10];
export const loops = sizes.map((n) => {
  const horizontal = n * (n + 1),
    width = 2 * n + 1;
  // The threshold outline steps in by one cell midway down each side.
  const inside = (x: number, y: number) =>
    x >= 0 && x < n && y >= 0 && y < n && (y < n / 2 || (x > 0 && x < n - 1));
  const edges = range(2 * horizontal).map((id) => {
    const h = id < horizontal,
      k = h ? id : id - horizontal,
      x = k % (h ? n : n + 1),
      y = Math.floor(k / (h ? n : n + 1));
    return {
      h,
      x,
      y,
      start: y * (n + 1) + x,
      end: y * (n + 1) + x + (h ? 1 : n + 1),
      pos: (2 * y + (h ? 0 : 1)) * width + 2 * x + (h ? 1 : 0),
      on: h
        ? inside(x, y - 1) !== inside(x, y)
        : inside(x - 1, y) !== inside(x, y),
    };
  });
  const sides = range(n * n).map((i) => {
    const x = i % n,
      y = Math.floor(i / n);
    return [
      i,
      i + n,
      horizontal + y * (n + 1) + x,
      horizontal + y * (n + 1) + x + 1,
    ];
  });
  return {
    n,
    width,
    edges,
    sides,
    clues: sides.map((row) => row.filter((id) => edges[id].on).length),
  };
});
type Drawing = { preset: number; marks: number[] };
export function complete(s: Drawing) {
  const { edges, sides, clues } = loops[s.preset],
    active = edges.filter((_, i) => s.marks[i] === 1);
  if (
    !active.length ||
    sides.some(
      (ids, i) => ids.filter((j) => s.marks[j] === 1).length !== clues[i],
    )
  )
    return false;
  const neighbours = new Map<number, number[]>();
  for (const e of active)
    for (const [a, b] of [
      [e.start, e.end],
      [e.end, e.start],
    ])
      neighbours.set(a, [...(neighbours.get(a) ?? []), b]);
  if ([...neighbours.values()].some((a) => a.length !== 2)) return false;
  const seen = new Set<number>(),
    stack = [active[0].start];
  while (stack.length) {
    const v = stack.pop()!;
    if (seen.has(v)) continue;
    seen.add(v);
    stack.push(...neighbours.get(v)!);
  }
  return seen.size === neighbours.size;
}
export const rangoli: Table<Drawing> = {
  undo: true,
  start(o) {
    return { preset: o.preset, marks: loops[o.preset].edges.map(() => 0) };
  },
  edits(before, after) {
    return after.marks.filter((v, i) => before.marks[i] !== v).length;
  },
  assist(s, focused) {
    const { edges } = loops[s.preset];
    const i =
      focused >= 0 && focused < edges.length
        ? focused
        : edges.findIndex((e, j) => e.on !== (s.marks[j] === 1));
    if (i < 0) return { message: "Every edge is correct." };
    const e = edges[i],
      value = e.on ? 1 : 2;
    return {
      action: i + ":" + value,
      message:
        (e.h ? "Horizontal" : "Vertical") +
        " edge at (" +
        (e.x + 1) +
        ", " +
        (e.y + 1) +
        ") · " +
        (e.on ? "Line" : "Cross"),
      cells: [e.pos],
    };
  },
  move(s, a) {
    if (a.startsWith("paint:")) {
      const match = /^paint:([012]):(\d+(?:,\d+)*)$/.exec(a);
      if (!match) return null;
      const ids = match[2].split(",").map(Number);
      if (ids.some((i) => !(i in s.marks))) return null;
      const marks = [...s.marks],
        value = Number(match[1]);
      if (ids.every((i) => marks[i] === value)) return null;
      ids.forEach((i) => {
        marks[i] = value;
      });
      return { ...s, marks };
    }
    const m = /^(\d+):([012])$/.exec(a);
    if (!m || !((+m[1]) in s.marks) || s.marks[+m[1]] === +m[2]) return null;
    const marks = [...s.marks];
    marks[+m[1]] = +m[2];
    return { ...s, marks };
  },
  hint(s, sel) {
    const { edges } = loops[s.preset];
    const i = edges.findIndex((e, i) => e.on !== (s.marks[i] === 1));
    const e = edges[i];
    return e
      ? `${e.h ? "Horizontal" : "Vertical"} edge at (${e.x + 1}, ${e.y + 1}) · ${e.on ? "Line" : "Cross"}`
      : "Check your loop" + (sel ? " marks" : "");
  },
  view(s, o, sel) {
    const d = loops[s.preset],
      tool = ["line", "cross", "erase"].indexOf(sel),
      at = new Map(d.edges.map((e, i) => [e.pos, i]));
    return {
      cols: d.width,
      result: complete(s) ? "Loop complete" : "",
      status:
        "One continuous loop · " +
        s.marks.filter((m) => m === 1).length +
        " lines",
      tools: ["Cycle", "Line", "Cross", "Erase"].map((v) => ({
        label: v,
        action: "@" + v.toLowerCase(),
        disabled: sel === v.toLowerCase(),
      })),
      cells: range(d.width ** 2).map((i) => {
        const x = i % d.width,
          y = Math.floor(i / d.width),
          edge = at.get(i);
        if (edge === undefined) {
          const clue = x % 2 && y % 2;
          return {
            text: clue
              ? String(d.clues[Math.floor(y / 2) * d.n + Math.floor(x / 2)])
              : "•",
            kind: clue ? "clue" : "vertex",
            label: clue ? "Clue" : "Vertex",
          };
        }
        const e = d.edges[edge],
          mark = s.marks[edge],
          value = tool < 0 ? (mark + 1) % 3 : [1, 2, 0][tool];
        return {
          text: mark === 2 ? "×" : e.h ? "━" : "┃",
          kind: "edge mark" + mark,
          label: `(${e.x + 1},${e.y + 1}) to (${e.x + (e.h ? 2 : 1)},${e.y + (e.h ? 1 : 2)}) ${["unknown", "line", "cross"][mark]}`,
          action: edge + ":" + value,
        };
      }),
    };
  },
};
