import { coord, range, step, type Table } from "../local/table.ts";
export const holes = range(49).filter(
  (i) => [2, 3, 4].includes(i % 7) || [2, 3, 4].includes(Math.floor(i / 7)),
);
export const witness = [
  [10, 24],
  [15, 17],
  [2, 16],
  [4, 2],
  [17, 15],
  [14, 16],
  [18, 4],
  [20, 18],
  [23, 9],
  [2, 16],
  [21, 23],
  [23, 9],
  [25, 23],
  [27, 25],
  [25, 11],
  [4, 18],
  [30, 16],
  [9, 23],
  [28, 30],
  [31, 29],
  [39, 25],
  [34, 32],
  [44, 30],
  [23, 37],
  [46, 44],
  [44, 30],
  [29, 31],
  [31, 33],
  [18, 32],
  [33, 31],
  [38, 24],
];
const jumps = holes.flatMap((a) =>
  [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ].flatMap(([dx, dy]) => {
    const c = step(a, dx * 2, dy * 2, 7);
    return holes.includes(c) ? [[a, c]] : [];
  }),
);
const legal = (s: number[], [a, c]: number[]) =>
  s.includes(a) && s.includes((a + c) / 2) && !s.includes(c);
const jump = (s: number[], [a, c]: number[]) =>
  [...s.filter((i) => i !== a && i !== (a + c) / 2), c].sort((x, y) => x - y);
const layouts = [holes.filter((i) => i !== 24)];
witness.forEach((m) => layouts.push(jump(layouts[layouts.length - 1], m)));
export const pebble: Table<number[]> = {
  undo: true,
  start: (o) => layouts[[26, 18, 0][o.preset]],
  move(s, a) {
    const m = jumps.find((j) => j.join(":") === a && legal(s, j));
    return m ? jump(s, m) : null;
  },
  hint(s) {
    const visited = new Set<string>();
    function solve(p: number[]): number[] | undefined {
      const id = p.join(),
        idx = layouts.findIndex((l) => l.join() === id);
      if (idx >= 0) return witness[idx] ?? [];
      if (visited.has(id) || visited.size >= 35000) return;
      visited.add(id);
      for (const m of jumps) if (legal(p, m) && solve(jump(p, m))) return m;
    }
    const m = solve(s);
    return m?.length
      ? "Jump " + coord(m[0], 7) + " to " + coord(m[1], 7)
      : "No verified continuation. Try Undo.";
  },
  view(s, o, sel) {
    const from = Number(sel || -1),
      moves = jumps.filter((m) => legal(s, m));
    return {
      cols: 7,
      result: s.length === 1 && s[0] === 24 ? "One stone at the centre" : "",
      status:
        s.length +
        " pebbles" +
        (moves.length
          ? " · Select a stone, then a landing"
          : s.length === 1 && s[0] !== 24
            ? " · One stone, wrong resting place"
            : " · No jumps left"),
      cells: range(49).map((i) => {
        const m = moves.find(([a, c]) => a === from && c === i),
          filled = s.includes(i);
        return {
          text: filled
            ? "●"
            : m
              ? "⊙"
              : i === 24
                ? "◎"
                : holes.includes(i)
                  ? "○"
                  : "",
          label:
            coord(i, 7) +
            (i === 24 ? " centre" : "") +
            (filled ? " pebble" : m ? " legal landing" : " empty"),
          kind: !holes.includes(i)
            ? "outside"
            : from === i
              ? "selected"
              : m
                ? "legal"
                : "stone",
          action: filled ? "@" + i : m ? m.join(":") : undefined,
        };
      }),
    };
  },
};
