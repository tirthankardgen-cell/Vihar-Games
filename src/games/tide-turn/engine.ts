import { firstOnRoute, range, type Table } from "../local/table.ts";
export const studies = [
  { cap: [3, 5], goal: [0, 4] },
  { cap: [5, 8], goal: [4, 0] },
  { cap: [3, 7, 10], goal: [0, 4, 6] },
];
type Study = { preset: number; volumes: number[] };
const name = (i: number) => String.fromCharCode(65 + i);
function transfer(s: Study, action: string): Study | null {
  const [verb, from, to] = action.split(":"),
    a = Number(from),
    b = Number(to);
  const { cap } = studies[s.preset],
    volumes = [...s.volumes];
  if (!Number.isInteger(a) || !(a in cap)) return null;
  if (verb === "fill") volumes[a] = cap[a];
  else if (verb === "empty") volumes[a] = 0;
  else if (verb === "pour" && b in cap && a !== b) {
    const n = Math.min(volumes[a], cap[b] - volumes[b]);
    volumes[a] -= n;
    volumes[b] += n;
  } else return null;
  return volumes.every((v, i) => v === s.volumes[i]) ? null : { ...s, volumes };
}
const solved = (s: Study) =>
  s.volumes.every((v, i) => v === studies[s.preset].goal[i]);
const label = (a: string) => {
  const [verb, i, j] = a.split(":");
  return verb === "pour"
    ? "Pour " + name(+i) + " into " + name(+j)
    : verb[0].toUpperCase() + verb.slice(1) + " " + name(+i);
};
export const tide: Table<Study> = {
  undo: true,
  start(o) {
    return { preset: o.preset, volumes: studies[o.preset].cap.map(() => 0) };
  },
  move: transfer,
  hint(s) {
    const indices = range(s.volumes.length),
      actions = indices.flatMap((i) => [
        "fill:" + i,
        "empty:" + i,
        ...indices.filter((j) => j !== i).map((j) => "pour:" + i + ":" + j),
      ]);
    const a = firstOnRoute(
      s,
      (p) => p.volumes.join(","),
      solved,
      (p) =>
        actions.flatMap((a) => {
          const next = transfer(p, a);
          return next ? [[a, next]] : [];
        }),
    );
    return a ? label(a) : "No route available";
  },
  view(s, o, selection) {
    const { cap, goal } = studies[s.preset],
      [src, dst] = selection.split(",").map(Number),
      a = Number.isInteger(src) ? src : 0,
      b = dst ?? (a === 0 ? 1 : 0);
    const action = "pour:" + a + ":" + b;
    return {
      cols: cap.length,
      status:
        "Target · " + goal.map((v, i) => name(i) + " " + v + " L").join(" / "),
      result: solved(s) ? "Measure balanced" : "",
      cells: cap.map((c, i) => ({
        text: name(i) + "\n" + s.volumes[i] + " / " + c + " L",
        label: `Vessel ${name(i)}, ${s.volumes[i]} of ${c} litres, target ${goal[i]}`,
        kind: "vessel",
        action: "@" + i + "," + (a === i ? b : a),
        level: s.volumes[i] / c,
        controls: ["fill:" + i, "empty:" + i].map((action) => ({
          label: label(action),
          action,
          disabled: !transfer(s, action),
        })),
      })),
      tools: [
        ...cap.map((_, i) => ({
          label: "To " + name(i),
          action: "@" + a + "," + i,
          disabled: i === a || i === b,
        })),
        { label: label(action), action, disabled: !transfer(s, action) },
      ],
    };
  },
};
