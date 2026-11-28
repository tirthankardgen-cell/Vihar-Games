export type Options = {
  preset: number;
  seats: number;
  seed: number;
  mode: string;
  human: number;
};
export type Cell = {
  text: string;
  label: string;
  kind?: string;
  controls?: Control[];
  action?: string;
};
export type Control = { label: string; action: string; disabled?: boolean };
export type View = {
  cols: number;
  cells: Cell[];
  status: string;
  tools?: Control[];
  result?: string;
  actor?: number;
  hint?: string;
  wide?: boolean;
  selected?: number;
  targets?: number[];
};
export interface Table<S> {
  start(options: Options): S;
  move(state: S, action: string, options: Options): S | null;
  view(state: S, options: Options, selection: string): View;
  bot?(state: S, options: Options): string;
  hint?(state: S, selection: string): string;
  automatic?(state: S): { action: string; delay: number } | null;
  assist?(
    state: S,
    focused: number,
  ): { message: string; action?: string; cells?: number[] };
  edits?(before: S, after: S): number;
  key?(key: string, selection: string): string | undefined;
  undo?: boolean;
  pushCount?(state: S): number;
}
export function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
export function shuffle<T>(items: T[], seed: number) {
  const next = random(seed);
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export const coord = (index: number, width: number) =>
  `${String.fromCharCode(65 + (index % width))}${Math.floor(index / width) + 1}`;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function step(
  index: number,
  dx: number,
  dy: number,
  width: number,
  height = width,
) {
  const x = (index % width) + dx,
    y = Math.floor(index / width) + dy;
  return x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
}
// Search only discrete legal transitions. Return the first action on a proven route.
export function firstOnRoute<S>(
  initial: S,
  key: (s: S) => string,
  goal: (s: S) => boolean,
  next: (s: S) => [string, S][],
  limit = 30000,
) {
  const queue: [S, string][] = [[initial, ""]],
    seen = new Set([key(initial)]);
  for (let i = 0; i < queue.length && i < limit; i++) {
    const [state, first] = queue[i];
    for (const [action, child] of next(state)) {
      if (goal(child)) return first || action;
      const id = key(child);
      if (!seen.has(id)) {
        seen.add(id);
        queue.push([child, first || action]);
      }
    }
  }
  return "";
}
