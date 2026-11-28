import { range, random, type Cell, type Options, type Table } from "./table.ts";
export const journeys: Record<number, number> = {
  1: 38,
  4: 14,
  9: 31,
  21: 42,
  28: 84,
  36: 44,
  51: 67,
  71: 91,
  80: 100,
  16: 6,
  47: 26,
  49: 11,
  56: 53,
  62: 19,
  64: 60,
  87: 24,
  93: 73,
  95: 75,
  98: 78,
};
const safe = [0, 8, 13, 21, 26, 34, 39, 47];
const marks = ["●", "◆", "▲", "✚"];
const basePath = [
  [6, 1],
  [6, 2],
  [6, 3],
  [6, 4],
  [6, 5],
  [5, 6],
  [4, 6],
  [3, 6],
  [2, 6],
  [1, 6],
  [0, 6],
  [0, 7],
  [0, 8],
];
const rotate = ([r, c]: number[], q: number): number[] =>
  q === 0 ? [r, c] : rotate([c, 14 - r], q - 1);
const track = range(4).flatMap((q) => basePath.map((p) => rotate(p, q)));
const seatQuarter = (seat: number, seats: number) =>
  seats === 2 ? seat * 2 : seat;
type Race = {
  tokens: number[][];
  actor: number;
  die: number;
  pending: boolean;
  sixes: number;
  rolls: number;
  message: string;
  result: string;
};
const movable = (p: number, die: number) =>
  p === -1 ? die === 6 : p < 56 && p + die <= 56;
const globalPos = (p: number, seat: number, seats: number) =>
  (p + 13 * seatQuarter(seat, seats)) % 52;
export function race(ludo: boolean): Table<Race> {
  function next(s: Race, extra: boolean) {
    return {
      ...s,
      pending: false,
      actor: extra ? s.actor : (s.actor + 1) % s.tokens.length,
      sixes: extra ? s.sixes : 0,
    };
  }
  function move(s: Race, a: string, o: Options): Race | null {
    if (s.result) return null;
    if (a === "roll") {
      if (s.pending) return null;
      const die =
        1 + Math.floor(random(o.seed + Math.imul(s.rolls, 2654435761))() * 6);
      const n = {
        ...s,
        die,
        rolls: s.rolls + 1,
        sixes: die === 6 ? s.sixes + 1 : 0,
        message: "Rolled " + die,
      };
      if (ludo) {
        if (n.sixes === 3)
          return next({ ...n, message: "Three sixes · turn passes" }, false);
        return s.tokens[s.actor].some((p) => movable(p, die))
          ? { ...n, pending: true }
          : next(
              { ...n, message: "Rolled " + die + " · no legal move" },
              die === 6,
            );
      }
      const origin = s.tokens[s.actor][0],
        raw = origin + die,
        end = raw > 100 ? origin : (journeys[raw] ?? raw);
      const tokens = s.tokens.map((t, i) => (i === s.actor ? [end] : t));
      n.message =
        `Player ${s.actor + 1} rolled ${die} · ${origin} → ${raw > 100 ? origin : raw}` +
        (raw > 100 ? " · overshoot" : journeys[raw] ? " → " + end : "");
      n.result = end === 100 ? "Player " + (s.actor + 1) + " reaches 100" : "";
      return next({ ...n, tokens }, false);
    }
    if (!s.pending || !/^[0-3]$/.test(a)) return null;
    const index = Number(a),
      start = s.tokens[s.actor][index];
    if (!movable(start, s.die)) return null;
    const tokens = s.tokens.map((t) => [...t]),
      finish = start < 0 ? 0 : start + s.die,
      cell = globalPos(finish, s.actor, tokens.length);
    tokens[s.actor][index] = finish;
    let capture = false;
    if (finish <= 50 && !safe.includes(cell))
      tokens.forEach((row, seat) => {
        if (seat !== s.actor)
          row.forEach((p, j) => {
            if (
              p >= 0 &&
              p <= 50 &&
              globalPos(p, seat, tokens.length) === cell
            ) {
              row[j] = -1;
              capture = true;
            }
          });
      });
    const result = tokens[s.actor].every((p) => p === 56)
      ? "Player " + (s.actor + 1) + " is home"
      : "";
    return next(
      {
        ...s,
        tokens,
        result,
        message: capture
          ? "Capture · roll again"
          : finish === 56
            ? "Home · roll again"
            : "Moved token " + (index + 1),
      },
      s.die === 6 || capture || finish === 56,
    );
  }
  return {
    start(o) {
      return {
        tokens: range(o.seats).map(() => (ludo ? [-1, -1, -1, -1] : [0])),
        actor: 0,
        die: 0,
        pending: false,
        sixes: 0,
        rolls: 0,
        message: "Roll to begin",
        result: "",
      };
    },
    move,
    bot(s, o) {
      if (!s.pending) return "roll";
      const choices = s.tokens[s.actor].flatMap((p, i) =>
        movable(p, s.die) ? [i] : [],
      );
      if (o.preset === 0)
        return String(choices[Math.floor(Math.random() * choices.length)]);
      return String(
        choices.sort((a, b) => {
          const rank = (i: number) => {
            const n = move(s, String(i), o)!;
            return (
              (n.actor === s.actor ? 100 : 0) +
              (s.tokens[s.actor][i] < 0 ? 45 : n.tokens[s.actor][i])
            );
          };
          return rank(b) - rank(a);
        })[0],
      );
    },
    view(s) {
      let cells: Cell[];
      if (!ludo)
        cells = range(100).map((i) => {
          const row = 9 - Math.floor(i / 10),
            col = i % 10,
            n = row * 10 + (row % 2 ? 10 - col : col + 1),
            to = journeys[n];
          const pieces = s.tokens
            .flatMap((t, j) => (t[0] === n ? [marks[j]] : []))
            .join("");
          return {
            text:
              n +
              (to ? (to > n ? " ↗" : " ↘") : "") +
              (pieces ? "\n" + pieces : ""),
            label: "Square " + n + (to ? " to " + to : "") + " " + pieces,
            kind: to ? (to > n ? "ladder" : "snake") : "",
          };
        });
      else {
        cells = range(225).map((i) => {
          const row = Math.floor(i / 15),
            col = i % 15;
          const q = row < 6 ? (col < 6 ? 0 : 1) : col < 6 ? 3 : 2;
          return {
            text: "",
            label: "",
            kind:
              (row < 6 || row > 8) && (col < 6 || col > 8)
                ? "yard yard" + q
                : "centre",
          };
        });
        const place = (p: number[], t: Cell) => {
          cells[p[0] * 15 + p[1]] = t;
        };
        track.forEach((p, i) =>
          place(p, {
            text: safe.includes(i) ? "✧" : "",
            label: "Track " + i,
            kind: "track",
          }),
        );
        s.tokens.forEach((tokens, seat) => {
          const q = seatQuarter(seat, s.tokens.length);
          range(6).forEach((i) =>
            place(rotate([7, i + 1], q), {
              text: "",
              label: "Home path " + (seat + 1),
              kind: "lane lane" + q,
            }),
          );
          tokens.forEach((v, j) => {
            const p =
              v < 0
                ? rotate([2 + Math.floor(j / 2) * 2, 2 + (j % 2) * 2], q)
                : v < 51
                  ? track[globalPos(v, seat, s.tokens.length)]
                  : rotate([7, 1 + v - 51], q);
            const i = p[0] * 15 + p[1],
              prev = cells[i],
              legal = s.actor === seat && s.pending && movable(v, s.die);
            cells[i] = {
              text: prev.text.replace("✧", "") + marks[seat],
              label: prev.label + " Player " + (seat + 1) + " token " + (j + 1),
              kind: "token lane" + q,
              action: legal ? String(j) : prev.action,
            };
          });
        });
      }
      return {
        cols: ludo ? 15 : 10,
        actor: s.actor,
        cells,
        status: s.message,
        result: s.result,
        tools: s.pending
          ? s.tokens[s.actor].map((v, i) => ({
              label: "Token " + (i + 1),
              action: String(i),
              disabled: !movable(v, s.die),
            }))
          : [{ label: "Roll die", action: "roll" }],
      };
    },
  };
}
