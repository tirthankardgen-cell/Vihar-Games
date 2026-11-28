import { coord, range, step, type Table } from "../local/table.ts";
type Point = [number, number];
const plates: { size: number; rays: Point[][]; extras: number[] }[] = [
  {
    size: 5,
    rays: [
      [
        [0, 4],
        [2, 4],
        [2, 2],
        [4, 2],
        [4, 0],
      ],
    ],
    extras: [17],
  },
  {
    size: 7,
    rays: [
      [
        [0, 6],
        [2, 6],
        [2, 4],
        [0, 4],
        [0, 2],
        [4, 2],
        [4, 0],
        [6, 0],
      ],
    ],
    extras: [42 + 1, 16],
  },
  {
    size: 9,
    rays: [
      [
        [0, 8],
        [2, 8],
        [2, 6],
        [0, 6],
        [0, 4],
        [3, 4],
        [3, 2],
      ],
      [
        [8, 0],
        [6, 0],
        [6, 2],
        [8, 2],
        [8, 4],
        [6, 4],
        [6, 6],
        [8, 6],
      ],
    ],
    extras: [73, 7],
  },
];
const vectors = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
function direction([x, y]: Point, [tx, ty]: Point) {
  return tx > x ? 0 : ty > y ? 1 : tx < x ? 2 : 3;
}
export const diagrams = plates.map(({ size, rays, extras }) => {
  const mirrors: number[] = [],
    solution: number[] = [],
    space = new Set<number>(),
    receivers = new Map<number, number>();
  const emitters = rays.map((points, label) => {
    let dist = 0;
    for (let i = 1; i < points.length; i++) {
      const [sx, sy] = points[i - 1],
        [x, y] = points[i],
        dir = direction(points[i - 1], points[i]),
        [dx, dy] = vectors[dir];
      dist = Math.abs(x - sx) + Math.abs(y - sy);
      for (let d = 0; d <= dist; d++) {
        const n = (sy + d * dy) * size + sx + d * dx;
        space.add(n);
        if (extras.includes(n)) receivers.set(n, label);
      }
      const end = y * size + x;
      if (i === points.length - 1) receivers.set(end, label);
      else {
        mirrors.push(end);
        const out = direction(points[i], points[i + 1]);
        solution.push([3, 2, 1, 0][dir] === out ? 0 : 1);
      }
    }
    return {
      cell: points[0][1] * size + points[0][0],
      dir: direction(points[0], points[1]),
    };
  });
  return { size, mirrors, solution, space, receivers, emitters };
});
type Prism = { preset: number; mirrors: number[] };
export function trace(s: Prism) {
  const d = diagrams[s.preset],
    paths = new Map<number, string>(),
    lit = new Set<number>();
  d.emitters.forEach(({ cell, dir }, label) => {
    const seen = new Set<string>();
    for (;;) {
      const [dx, dy] = vectors[dir];
      cell = step(cell, dx, dy, d.size);
      const key = cell + ":" + dir;
      if (
        !d.space.has(cell) ||
        seen.has(key) ||
        d.emitters.some((e) => e.cell === cell)
      )
        break;
      seen.add(key);
      const stroke = dir % 2 === 0 ? (label ? "┄" : "─") : label ? "┆" : "│";
      paths.set(
        cell,
        paths.has(cell) && paths.get(cell) !== stroke ? "┼" : stroke,
      );
      if (d.receivers.get(cell) === label) lit.add(cell);
      const i = d.mirrors.indexOf(cell);
      if (i >= 0) dir = (s.mirrors[i] ? [1, 0, 3, 2] : [3, 2, 1, 0])[dir];
    }
  });
  return { lit, paths };
}
export const prism: Table<Prism> = {
  undo: true,
  start(o) {
    return {
      preset: o.preset,
      mirrors: diagrams[o.preset].solution.map((v, i) =>
        i % 3 === 1 ? v : 1 - v,
      ),
    };
  },
  move(s, a) {
    if (!/^\d+$/.test(a) || !((+a) in s.mirrors)) return null;
    const mirrors = [...s.mirrors];
    mirrors[+a] = 1 - mirrors[+a];
    return { ...s, mirrors };
  },
  assist(s, focused) {
    const d = diagrams[s.preset],
      i =
        focused >= 0 && focused < d.mirrors.length
          ? focused
          : s.mirrors.findIndex((v, j) => v !== d.solution[j]);
    if (i < 0) return { message: "All mirrors are aligned." };
    return {
      message: "Mirror at " + coord(d.mirrors[i], d.size) + " aligned.",
      cells: [d.mirrors[i]],
      action: s.mirrors[i] !== d.solution[i] ? String(i) : undefined,
    };
  },
  hint(s, sel) {
    const d = diagrams[s.preset],
      i =
        sel !== "" && (+sel) in s.mirrors
          ? +sel
          : s.mirrors.findIndex((v, i) => v !== d.solution[i]);
    return (
      "Set " +
      coord(d.mirrors[i], d.size) +
      " to " +
      (d.solution[i] ? "\\" : "/")
    );
  },
  view(s) {
    const d = diagrams[s.preset],
      { lit, paths } = trace(s);
    return {
      cols: d.size,
      status: lit.size + " / " + d.receivers.size + " receivers lit",
      result: lit.size === d.receivers.size ? "All receivers lit" : "",
      cells: range(d.size ** 2).map((i) => {
        const m = d.mirrors.indexOf(i),
          e = d.emitters.findIndex((e) => e.cell === i),
          r = d.receivers.get(i),
          wall = !d.space.has(i);
        const text =
          m >= 0
            ? s.mirrors[m]
              ? "╲"
              : "╱"
            : e >= 0
              ? ["A", "B"][e] + ["→", "↓", "←", "↑"][d.emitters[e].dir]
              : r !== undefined
                ? (lit.has(i) ? "✓" : "◎") + ["A", "B"][r]
                : paths.get(i) || "";
        return {
          text,
          label:
            coord(i, d.size) +
            " " +
            (m >= 0
              ? "mirror "
              : e >= 0
                ? "emitter "
                : r !== undefined
                  ? "receiver "
                  : wall
                    ? "wall "
                    : "") +
            text,
          kind:
            m >= 0
              ? "mirror"
              : wall
                ? "hatch"
                : r !== undefined
                  ? "receiver"
                  : "beam",
          action: m >= 0 ? String(m) : undefined,
        };
      }),
    };
  },
};
