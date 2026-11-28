import { editions, localModes, type EditionId } from "@/lib/catalog/editions";
import type { Table, Options } from "@/games/local/table";
export type Run<S> = {
  options: Options;
  state: S;
  names: string[];
  actions: string[];
  cursor: number;
  count: number;
  pushes: number;
  hints: number;
  seconds: number;
  wait: number;
  tally: number[];
  best: number[] | null;
};
export function createRun<S>(
  table: Table<S>,
  options: Options,
  names: string[],
): Run<S> {
  return {
    options,
    state: table.start(options),
    names,
    actions: [],
    cursor: 0,
    count: 0,
    pushes: 0,
    hints: 0,
    seconds: 0,
    wait: 0,
    tally: [0, 0, 0],
    best: null,
  };
}
export const sessionKey = (id: string) => "vihar-games:" + id + ":session:v1";
export function save<S>(id: string, run: Run<S>) {
  const { state, ...data } = run;
  void state;
  localStorage.setItem(sessionKey(id), JSON.stringify({ version: 1, ...data }));
}
export function replay<S>(
  engine: Table<S>,
  o: Options,
  actions: string[],
  cursor: number,
) {
  let state = engine.start(o);
  for (let i = 0; i < cursor; i++) {
    const next = engine.move(state, actions[i], o);
    if (next === null) throw Error("Invalid saved move");
    state = next;
  }
  return state;
}
export function restore<S>(
  id: EditionId,
  engine: Table<S>,
  raw: string,
): Run<S> {
  const data = JSON.parse(raw),
    o = data?.options;
  if (
    data?.version !== 1 ||
    !o ||
    !localModes(id).includes(o.mode) ||
    !Number.isInteger(o.seed) ||
    o.seed < 0 ||
    o.seed > 0xffffffff ||
    !Number.isInteger(o.seats) ||
    o.seats < 1 ||
    o.seats > 4 ||
    !Number.isInteger(o.human) ||
    o.human < 0 ||
    o.human >= o.seats ||
    !Number.isInteger(o.preset) ||
    o.preset < 0 ||
    o.preset >= editions[id].presets.length ||
    !Array.isArray(data.names) ||
    data.names.length !== o.seats ||
    !data.names.every(
      (s: unknown) => typeof s === "string" && s.length <= 24,
    ) ||
    !Array.isArray(data.actions) ||
    data.actions.length > 20000 ||
    !data.actions.every(
      (s: unknown) => typeof s === "string" && s.length <= 4096,
    ) ||
    !Number.isInteger(data.cursor) ||
    data.cursor < 0 ||
    data.cursor > data.actions.length ||
    ![data.count, data.seconds, data.pushes, data.hints, data.wait].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    data.wait > 1500
  )
    throw Error("Damaged save");
  if (
    ["solo", "practice"].includes(o.mode)
      ? o.seats !== 1
      : o.seats < 2 ||
        (!["ludo", "memory-match", "snakes-and-ladders"].includes(id) &&
          o.seats !== 2)
  )
    throw Error("Invalid seats");
  if (
    data.best !== null &&
    (!Array.isArray(data.best) ||
      !data.best.every(
        (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0,
      ))
  )
    throw Error("Invalid record");
  const tally =
    Array.isArray(data.tally) &&
    data.tally.length === 3 &&
    data.tally.every(
      (n: unknown) =>
        typeof n === "number" && Number.isSafeInteger(n) && n >= 0,
    )
      ? data.tally
      : [0, 0, 0];
  if (data.cursor < data.actions.length)
    replay(engine, o, data.actions, data.actions.length);
  return {
    ...createRun(engine, o, data.names),
    ...data,
    tally,
    state: replay(engine, o, data.actions, data.cursor),
  };
}
export const formatTime = (seconds: number) =>
  Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
