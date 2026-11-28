import { coord, range, shuffle, type Table } from "../local/table.ts";
export const keepsakes = [
  "Teacup",
  "Key",
  "Leaf",
  "Shell",
  "Bell",
  "Fish",
  "Flower",
  "Umbrella",
  "Kite",
  "Lamp",
  "Book",
  "Pear",
  "Feather",
  "Boat",
  "Moon",
];
export const symbols = [
  "☕",
  "⚿",
  "❧",
  "◉",
  "♧",
  "◁",
  "✿",
  "☂",
  "◇",
  "♨",
  "▤",
  "♢",
  "❦",
  "⛵",
  "☾",
];
type Memory = {
  deck: number[];
  matched: number[];
  up: number[];
  scores: number[];
  actor: number;
  attempts: number;
};
export const memory: Table<Memory> = {
  start(o) {
    const pairs = range([6, 10, 15][o.preset]);
    return {
      deck: shuffle([...pairs, ...pairs], o.seed),
      matched: [],
      up: [],
      scores: Array(o.mode === "solo" ? 1 : o.seats).fill(0),
      actor: 0,
      attempts: 0,
    };
  },
  automatic(s) {
    return s.up.length === 2 ? { action: "hide", delay: 1500 } : null;
  },
  move(s, a) {
    if (a === "hide")
      return s.up.length === 2
        ? { ...s, up: [], actor: (s.actor + 1) % s.scores.length }
        : null;
    if (!/^\d+$/.test(a)) return null;
    const i = Number(a);
    if (
      i >= s.deck.length ||
      s.up.length === 2 ||
      s.up.includes(i) ||
      s.matched.includes(i)
    )
      return null;
    if (!s.up.length) return { ...s, up: [i] };
    const first = s.up[0],
      attempts = s.attempts + 1;
    if (s.deck[first] !== s.deck[i]) return { ...s, up: [first, i], attempts };
    const scores = [...s.scores];
    scores[s.actor]++;
    return {
      ...s,
      matched: [...s.matched, first, i],
      scores,
      up: [],
      attempts,
    };
  },
  view(s, o) {
    const done = s.matched.length === s.deck.length,
      cols = [4, 5, 6][o.preset];
    const winners = s.scores.flatMap((v, i) =>
      v === Math.max(...s.scores) ? [i + 1] : [],
    );
    const result = done
      ? s.scores.length === 1
        ? "Collection complete"
        : winners.length > 1
          ? "Shared win · Players " + winners.join(" & ")
          : "Player " + winners[0] + " wins"
      : "";
    return {
      cols,
      actor: s.actor,
      result,
      status:
        `${s.matched.length / 2} / ${s.deck.length / 2} pairs · ${s.attempts} attempts` +
        (s.scores.length > 1 ? " · Points " + s.scores.join(" / ") : ""),
      cells: s.deck.map((v, i) => {
        const visible = s.matched.includes(i) || s.up.includes(i);
        return {
          text: visible ? symbols[v] : "✥",
          label: coord(i, cols) + ", " + (visible ? keepsakes[v] : "face down"),
          kind: visible ? "face" : "back",
          action: String(i),
        };
      }),
    };
  },
};
