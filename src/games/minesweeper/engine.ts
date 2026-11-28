import { coord, range, shuffle, step, type Table } from "../local/table.ts";
export const fields = [
  [9, 9, 10],
  [16, 16, 40],
  [30, 16, 99],
];
type Minefield = {
  mines: number[];
  marks: number[];
  first: number;
  result: string;
  replay: boolean;
};
function around(i: number, w: number, h: number) {
  return [-1, 0, 1]
    .flatMap((y) =>
      [-1, 0, 1].filter((x) => x || y).map((x) => step(i, x, y, w, h)),
    )
    .filter((j) => j >= 0);
}
export const minesweeper: Table<Minefield> = {
  start(o) {
    const [w, h] = fields[o.preset];
    return {
      mines: [],
      marks: Array(w * h).fill(0),
      first: -1,
      result: "",
      replay: false,
    };
  },
  move(s, action, o) {
    const [w, h, count] = fields[o.preset];
    if (action === "replay" && s.first >= 0) {
      const fresh = {
        ...s,
        marks: Array(w * h).fill(0),
        result: "",
        replay: true,
      };
      return minesweeper.move(fresh, "open:" + s.first, o);
    }
    if (s.result || !/^(flag|open):\d+$/.test(action)) return null;
    const [tool, index] = action.split(":"),
      i = Number(index);
    if (i >= w * h) return null;
    const marks = [...s.marks];
    if (tool === "flag") {
      if (
        marks[i] === 1 ||
        (marks[i] === 0 && marks.filter((v) => v === 2).length >= count)
      )
        return null;
      marks[i] = marks[i] === 2 ? 0 : 2;
      return { ...s, marks };
    }
    if (marks[i] === 2) return null;
    const neighbours = around(i, w, h),
      excluded = new Set([i, ...neighbours]);
    const mines =
      s.first >= 0
        ? s.mines
        : shuffle(
            range(w * h).filter((j) => !excluded.has(j)),
            o.seed,
          ).slice(0, count);
    const mineSet = new Set(mines),
      nearby = (j: number) =>
        around(j, w, h).filter((k) => mineSet.has(k)).length;
    const queue =
      marks[i] === 1 ? neighbours.filter((j) => marks[j] === 0) : [i];
    if (
      !queue.length ||
      (marks[i] === 1 &&
        (!nearby(i) ||
          neighbours.filter((j) => marks[j] === 2).length !== nearby(i)))
    )
      return null;
    let hit = false;
    for (let j = 0; j < queue.length; j++) {
      const k = queue[j];
      if (marks[k]) continue;
      marks[k] = 1;
      if (mineSet.has(k)) hit = true;
      else if (!nearby(k))
        queue.push(...around(k, w, h).filter((n) => !marks[n]));
    }
    return {
      ...s,
      marks,
      mines,
      first: s.first < 0 ? i : s.first,
      result: hit
        ? "Mine revealed"
        : marks.filter((v) => v === 1).length === w * h - count
          ? "Minefield cleared"
          : "",
    };
  },
  view(s, o, selection) {
    const [w, h, count] = fields[o.preset],
      mineSet = new Set(s.mines);
    return {
      cols: w,
      wide: w > h,
      result: s.result,
      status: `${count - s.marks.filter((v) => v === 2).length} flags available · ${selection === "flag" ? "Flag" : "Reveal"} mode`,
      tools: [
        { label: "Reveal", action: "@open" },
        { label: "Flag", action: "@flag" },
      ],
      cells: s.marks.map((v, i) => {
        const n = around(i, w, h).filter((j) => mineSet.has(j)).length;
        const text =
          v === 2
            ? "⚑"
            : mineSet.has(i) && s.result === "Mine revealed"
              ? "✹"
              : v === 1 && n
                ? String(n)
                : "";
        return {
          text,
          kind: v === 1 ? "open clue" + n : "covered",
          label: coord(i, w) + ", " + (text || (v === 1 ? "clear" : "covered")),
          action: (selection === "flag" ? "flag:" : "open:") + i,
        };
      }),
    };
  },
};
