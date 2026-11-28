import { coord, range, step, type Options, type Table } from "./table.ts";

export type StrategyId = "checkers" | "reversi" | "connect-four";
type Position = {
  board: number[];
  actor: number;
  chain: number;
  quiet: number;
  history: string[];
  result: string;
  passed: boolean;
};
type Move = { from: number; to: number; captures: number[] };
const directions = [-1, 0, 1].flatMap((dx) =>
  [-1, 0, 1].filter((dy) => dx || dy).map((dy) => [dx, dy]),
);
const side = (actor: number) => (actor === 0 ? 1 : -1);
const code = (m: Move) => m.from + ":" + m.to;
const positionKey = (s: Position) => s.actor + "/" + s.board.join(",");
export function strategy(id: StrategyId): Table<Position> {
  const checkers = id === "checkers",
    reversi = id === "reversi",
    width = id === "connect-four" ? 7 : 8;
  function legal(s: Position): Move[] {
    const b = s.board,
      own = side(s.actor),
      moves: Move[] = [];
    if (width === 7) {
      for (let x = 0; x < 7; x++) {
        for (let i = 35 + x; i >= 0; i -= 7)
          if (!b[i]) {
            moves.push({ from: -1, to: i, captures: [] });
            break;
          }
      }
    } else if (reversi) {
      b.forEach((v, i) => {
        if (v) return;
        const captures: number[] = [];
        for (const [dx, dy] of directions) {
          const line: number[] = [];
          let j = step(i, dx, dy, 8);
          while (j >= 0 && b[j] === -own) {
            line.push(j);
            j = step(j, dx, dy, 8);
          }
          if (b[j] === own) captures.push(...line);
        }
        if (captures.length) moves.push({ from: -1, to: i, captures });
      });
    } else {
      b.forEach((v, i) => {
        if (Math.sign(v) !== own || (s.chain >= 0 && i !== s.chain)) return;
        for (const dy of Math.abs(v) === 2 ? [-1, 1] : [-own])
          for (const dx of [-1, 1]) {
            const j = step(i, dx, dy, 8);
            if (j < 0) continue;
            const k = step(j, dx, dy, 8);
            if (!b[j] && s.chain < 0)
              moves.push({ from: i, to: j, captures: [] });
            if (Math.sign(b[j]) === -own && k >= 0 && !b[k])
              moves.push({ from: i, to: k, captures: [j] });
          }
      });
      if (moves.some((m) => m.captures.length))
        return moves.filter((m) => m.captures.length);
    }
    return moves;
  }
  function advance(s: Position, m: Move, record = true): Position {
    const own = side(s.actor),
      b = [...s.board];
    const piece = checkers ? b[m.from] : own;
    if (checkers) b[m.from] = 0;
    m.captures.forEach((i) => {
      b[i] = reversi ? own : 0;
    });
    const crowned =
      checkers && Math.abs(piece) === 1 && (m.to < 8 || m.to >= 56);
    b[m.to] = crowned ? own * 2 : piece;
    const next = { ...s, board: b, passed: false, chain: -1 };
    if (width === 7) {
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ]) {
        let length = 1;
        for (const d of [-1, 1]) {
          let j = step(m.to, dx * d, dy * d, 7, 6);
          while (j >= 0 && b[j] === own) {
            length++;
            j = step(j, dx * d, dy * d, 7, 6);
          }
        }
        if (length >= 4) next.result = `Player ${s.actor + 1} connects four`;
      }
      if (!next.result && b.every(Boolean)) next.result = "Draw";
    }
    if (checkers) {
      next.quiet = Math.abs(piece) === 1 || m.captures.length ? 0 : s.quiet + 1;
      if (!crowned && m.captures.length) {
        next.chain = m.to;
        if (legal(next).length) return next;
        next.chain = -1;
      }
    }
    next.actor = 1 - s.actor;
    if (width === 8 && !legal(next).length) {
      if (checkers) next.result = `Player ${s.actor + 1} wins`;
      else {
        next.actor = s.actor;
        next.passed = true;
        if (!legal(next).length) {
          const diff = b.reduce((a, v) => a + v, 0);
          next.result = diff === 0 ? "Draw" : `Player ${diff > 0 ? 1 : 2} wins`;
        }
      }
    }
    if (checkers && record) {
      const key = positionKey(next);
      next.history = next.quiet ? [...s.history, key] : [key];
      if (
        !next.result &&
        (next.quiet >= 80 || next.history.filter((k) => k === key).length >= 3)
      )
        next.result = "Draw";
    }
    return next;
  }
  function rating(
    s: Position,
    actor: number,
    depth: number,
    alpha: number,
    beta: number,
  ): number {
    if (s.result)
      return s.result === "Draw"
        ? 0
        : (s.result.startsWith(`Player ${actor + 1}`) ? 1 : -1) *
            (10000 + depth);
    if (!depth)
      return (
        side(actor) *
        s.board.reduce((sum, v, i) => {
          if (width === 7) return sum + v * (4 - Math.abs((i % 7) - 3));
          if (checkers)
            return (
              sum +
              v * 5 +
              (v === 1
                ? 7 - Math.floor(i / 8)
                : v === -1
                  ? -Math.floor(i / 8)
                  : 0)
            );
          return sum + v * ([0, 7, 56, 63].includes(i) ? 20 : 1);
        }, 0)
      );
    const maximize = actor === s.actor;
    let best = maximize ? -Infinity : Infinity;
    for (const move of legal(s)) {
      const score = rating(
        advance(s, move, false),
        actor,
        depth - 1,
        alpha,
        beta,
      );
      best = maximize ? Math.max(best, score) : Math.min(best, score);
      if (maximize) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  return {
    start() {
      const board = range(width === 7 ? 42 : 64).map((i) => {
        if (reversi)
          return [27, 36].includes(i) ? -1 : [28, 35].includes(i) ? 1 : 0;
        if (!checkers || ((i % 8) + Math.floor(i / 8)) % 2 === 0) return 0;
        return i < 24 ? -1 : i >= 40 ? 1 : 0;
      });
      const state = {
        board,
        actor: 0,
        chain: -1,
        quiet: 0,
        history: [] as string[],
        result: "",
        passed: false,
      };
      state.history = [positionKey(state)];
      return state;
    },
    move(s, a) {
      const m = !s.result && legal(s).find((m) => code(m) === a);
      return m ? advance(s, m) : null;
    },
    bot(s, o: Options) {
      const moves = legal(s);
      if (!o.preset)
        return code(moves[Math.floor(Math.random() * moves.length)]);
      const ranked = moves.map((m) => ({
        m,
        value: rating(
          advance(s, m, false),
          s.actor,
          o.preset === 1 ? 1 : 3,
          -Infinity,
          Infinity,
        ),
      }));
      return code(ranked.sort((a, b) => b.value - a.value)[0].m);
    },
    view(s, o, selection) {
      const moves = legal(s),
        from = s.chain >= 0 ? s.chain : Number(selection || -2);
      const totals = [1, -1].map(
        (sign) => s.board.filter((v) => Math.sign(v) === sign).length,
      );
      const status = checkers
        ? s.chain >= 0
          ? "Continue this jump"
          : moves.some((m) => m.captures.length)
            ? "Capture required"
            : "Select a piece, then its destination"
        : reversi
          ? `${s.passed ? "Forced pass · " : ""}Black ${totals[0]} · White ${totals[1]}`
          : "Choose a column to drop a disc";
      return {
        cols: width,
        status,
        actor: s.actor,
        result: s.result,
        cells: s.board.map((v, i) => {
          const move = moves.find((m) =>
            width === 7
              ? m.to % 7 === i % 7
              : m.to === i && (!checkers || m.from === from),
          );
          const source = checkers && moves.some((m) => m.from === i);
          const mark =
            Math.abs(v) === 2
              ? "♛"
              : v > 0
                ? "●"
                : v < 0
                  ? "○"
                  : move && width === 8
                    ? "·"
                    : "";
          return {
            text: mark,
            label: `${coord(i, width)}, ${v ? "player " + (v > 0 ? 1 : 2) + (Math.abs(v) === 2 ? " king" : " disc") : "empty"}`,
            kind: [
              `side${Math.sign(v) + 1}`,
              from === i ? "selected" : "",
              checkers && ((i % 8) + Math.floor(i / 8)) % 2 ? "dark" : "",
              move ? "legal" : "",
            ].join(" "),
            action: move ? code(move) : source ? "@" + i : undefined,
          };
        }),
      };
    },
  };
}
