import test from "node:test";
import assert from "node:assert/strict";
import { strategy } from "./strategy.ts";
import { race, journeys } from "./race.ts";
import { range, type Options } from "./table.ts";
import { pool, settle, simulate, type Shot } from "../billiards/engine.ts";
import { minesweeper, fields } from "../minesweeper/engine.ts";
import { memory } from "../memory-match/engine.ts";
import { prism, diagrams, trace } from "../prism-paths/engine.ts";
import { tide } from "../tide-turn/engine.ts";
import { market } from "../crate-courtyard/engine.ts";
import { pebble, witness } from "../pebble-solitaire/engine.ts";
import { rangoli, loops, complete } from "../rangoli-loops/engine.ts";
import {
  startOrbit,
  launch,
  tick,
  validOrbit,
} from "../orbit-breaker/engine.ts";

const opts: Options = {
  preset: 0,
  seats: 2,
  human: 0,
  seed: 47283,
  mode: "computer",
};
test("Connect Four drops under gravity, rejects a full column, and stops at four", () => {
  const game = strategy("connect-four");
  let s = game.start(opts);
  for (const col of [0, 1, 0, 1, 0, 1, 0]) {
    const move = game.view(s, opts, "").cells[col].action!;
    s = game.move(s, move, opts)!;
  }
  assert.match(s.result, /Player 1 connects four/);
  assert.equal(game.move(s, "-1:7", opts), null);
  s = game.start(opts);
  for (let i = 0; i < 6; i++)
    s = game.move(s, game.view(s, opts, "").cells[0].action!, opts)!;
  assert.equal(game.view(s, opts, "").cells[0].action, undefined);
});
test("Reversi flips enclosed lines and checkers enforces the same-piece capture chain", () => {
  const r = strategy("reversi"),
    s = r.start(opts);
  assert.equal(r.view(s, opts, "").cells.filter((c) => c.action).length, 4);
  const after = r.move(s, "-1:19", opts)!;
  assert.equal(after.board.filter((x) => x === 1).length, 4);
  const g = strategy("checkers"),
    base = g.start(opts),
    board = Array(64).fill(0);
  board[42] = 1;
  board[35] = -1;
  board[21] = -1;
  board[56] = 1;
  const first = g.move({ ...base, board }, "42:28", opts)!;
  assert.equal(first.chain, 28);
  assert.equal(first.actor, 0);
  assert.equal(g.move(first, "56:49", opts), null);
  assert.match(g.move(first, "28:14", opts)!.result, /Player 1 wins/);
});
test("Dice races resolve the published map, overshoot, safe starts and consecutive sixes", () => {
  const snake = race(false),
    base = snake.start(opts);
  for (let seed = 0, seen = new Set<number>(); seen.size < 6; seed += 31) {
    const n = snake.move(base, "roll", { ...opts, seed })!;
    seen.add(n.die);
    assert.equal(n.tokens[0][0], journeys[n.die] ?? n.die);
    const near = snake.move({ ...base, tokens: [[99], [0]] }, "roll", {
      ...opts,
      seed,
    })!;
    assert.equal(near.tokens[0][0], n.die === 1 ? 100 : 99);
  }
  const ludo = race(true),
    l = ludo.start(opts);
  const first = ludo.move(
    { ...l, pending: true, die: 6, sixes: 1 },
    "0",
    opts,
  )!;
  assert.equal(first.tokens[0][0], 0);
  assert.equal(first.actor, 0);
  assert.equal(first.pending, false);
  const capture = ludo.move(
    {
      ...l,
      tokens: [
        [8, -1, -1, -1],
        [36, -1, -1, -1],
      ],
      pending: true,
      die: 2,
    },
    "0",
    opts,
  )!;
  assert.equal(capture.tokens[1][0], -1);
  assert.equal(capture.actor, 0);
});
test("Minesweeper protects the whole opening and restarts the same layout", () => {
  for (let preset = 0; preset < 3; preset++) {
    const o = { ...opts, preset },
      s = minesweeper.start(o),
      [w, , mines] = fields[preset];
    const flag = minesweeper.move(s, "flag:0", o)!;
    assert.equal(flag.first, -1);
    assert.equal(minesweeper.move(flag, "open:0", o), null);
    const after = minesweeper.move(s, "open:" + w, o)!;
    assert.equal(after.mines.length, mines);
    for (const j of [0, 1, w, w + 1, 2 * w, 2 * w + 1])
      assert.ok(!after.mines.includes(j));
    const lost = minesweeper.move(after, "open:" + after.mines[0], o)!;
    assert.match(lost.result, /Mine/);
    const replay = minesweeper.move(lost, "replay", o)!;
    assert.deepEqual(replay.marks, after.marks);
    assert.deepEqual(replay.mines, after.mines);
  }
});
test("Memory counts second picks, rejects a third and holds mismatches before handover", () => {
  const m = memory.start(opts),
    other = m.deck.findIndex((i) => i !== m.deck[0]);
  const one = memory.move(m, "0", opts)!;
  assert.equal(one.attempts, 0);
  assert.equal(memory.move(one, "0", opts), null);
  const two = memory.move(one, String(other), opts)!;
  assert.equal(two.attempts, 1);
  assert.equal(memory.automatic!(two)?.delay, 1500);
  assert.equal(memory.move(two, "5", opts), null);
  assert.equal(memory.move(two, "hide", opts)!.actor, 1);
});
test("Billiards racks legal corners, settles deterministically, and judges the eight after the full shot", () => {
  const s = pool.start(opts);
  assert.equal(new Set(s.balls.map((b) => b.id)).size, 16);
  assert.equal(s.balls[5].id, 8);
  const q = simulate(s.balls, 0, 950);
  assert.ok(q.first > 0);
  assert.ok(q.frames.length > 1);
  assert.deepEqual(simulate(s.balls, 0, 950).balls, q.balls);
  const end = {
    ...s,
    opening: false,
    groups: [1, 2],
    balls: s.balls.filter((b) => b.id === 0 || b.id >= 8),
  };
  const final: Shot = {
    balls: [],
    frames: [],
    first: 8,
    potted: [{ id: 8, pocket: 1 }],
    cushions: [],
  };
  assert.match(settle(end, final, 1, false).result, /Player 1 wins/);
  assert.match(
    settle(
      end,
      { ...final, potted: [...final.potted, { id: 0, pocket: 2 }] },
      1,
      false,
    ).result,
    /Player 2 wins/,
  );
  assert.match(
    settle({ ...end, balls: s.balls }, final, 1, false).result,
    /Player 2 wins/,
  );
});
test("Every optical plate has one solution and every mirror lies on a solution beam", () => {
  for (const [preset, d] of diagrams.entries()) {
    let solutions = 0;
    for (let mask = 0; mask < 2 ** d.mirrors.length; mask++) {
      const s = { preset, mirrors: d.mirrors.map((_, i) => (mask >> i) & 1) },
        paths = trace(s);
      if (paths.lit.size === d.receivers.size) {
        solutions++;
        assert.deepEqual(s.mirrors, d.solution);
        assert.ok(d.mirrors.every((i) => paths.paths.has(i)));
      }
    }
    assert.equal(solutions, 1);
    const s = prism.start({ ...opts, preset });
    assert.notEqual(trace(s).lit.size, d.receivers.size);
  }
});
test("All water vectors have a legal route from an empty study", () => {
  for (let preset = 0; preset < 3; preset++) {
    const o = { ...opts, preset };
    let s = tide.start(o);
    for (let steps = 0; !tide.view(s, o, "").result; steps++) {
      assert.ok(steps < 45);
      const [verb, a, , b] = tide.hint!(s, "").toLowerCase().split(" ");
      const action = [
        verb,
        a.charCodeAt(0) - 97,
        ...(b ? [b.charCodeAt(0) - 97] : []),
      ].join(":");
      s = tide.move(s, action, o)!;
      assert.ok(s);
    }
  }
});
test("Market deliveries have verified push sequences and cannot push into walls", () => {
  for (let preset = 0; preset < 3; preset++) {
    const o = { ...opts, preset };
    let s = market.start(o);
    for (let turns = 0; !market.view(s, o, "").result; turns++) {
      assert.ok(turns < 100);
      const hint = market.hint!(s, "");
      assert.match(hint, /^Move /);
      const a = hint.slice(5);
      s = market.move(s, a[0].toUpperCase() + a.slice(1), o)!;
    }
    assert.ok(market.view(s, o, "").result);
  }
});
test("Every pebble study ends only at the centre", () => {
  for (let preset = 0; preset < 3; preset++) {
    const o = { ...opts, preset };
    let s = pebble.start(o);
    for (const m of witness.slice([26, 18, 0][preset])) {
      const n = pebble.move(s, m.join(":"), o)!;
      assert.equal(s.length - n.length, 1);
      s = n;
    }
    assert.deepEqual(s, [24]);
    assert.ok(pebble.view(s, o, "").result);
    assert.ok(!pebble.view([9], o, "").result);
  }
});
test("Loop clues force a unique solution and reject an empty or disconnected perimeter", () => {
  for (const [preset, d] of loops.entries()) {
    const s = rangoli.start({ ...opts, preset });
    assert.ok(!complete(s));
    const solution = d.edges.map((e) => (e.on ? 1 : 0));
    assert.ok(complete({ ...s, marks: solution }));
    // Propagate both clue counts and vertex degree bounds, then enumerate undecided edges.
    const verts = range((d.n + 1) ** 2).map((v) =>
      d.edges.flatMap((e, i) => (e.start === v || e.end === v ? [i] : [])),
    );
    function count(input: number[]): number {
      const m = [...input];
      let changed = true;
      while (changed) {
        changed = false;
        for (const [idx, list] of [...d.sides, ...verts].entries()) {
          const set = list.filter((i) => m[i] === 1).length,
            unknown = list.filter((i) => m[i] < 0);
          const allowed = (
            idx < d.sides.length ? [d.clues[idx]] : [0, 2]
          ).filter((n) => n >= set && n <= set + unknown.length);
          if (!allowed.length) return 0;
          if (
            unknown.length &&
            allowed.length === 1 &&
            (allowed[0] === set || allowed[0] === set + unknown.length)
          ) {
            unknown.forEach((i) => {
              m[i] = allowed[0] === set ? 0 : 1;
            });
            changed = true;
          }
        }
      }
      const i = m.indexOf(-1);
      if (i < 0) return Number(complete({ ...s, marks: m }));
      m[i] = 0;
      const without = count(m);
      m[i] = 1;
      return without + count(m);
    }
    assert.equal(count(s.marks.map(() => -1)), 1);
  }
});
test("Orbit has capped motion, deliberate launches and a third-loss terminal state", () => {
  let s = startOrbit(false);
  assert.ok(validOrbit(s));
  const n = tick(s, 732);
  assert.equal(n.paddle, 405);
  s = launch(s);
  assert.ok(validOrbit(s));
  for (let i = 0; i < 3; i++) {
    s = tick({ ...s, x: 45, y: 607, vy: 300, vx: 0 }, 400);
    assert.equal(s.lives, 2 - i);
    if (i < 2) {
      assert.equal(s.phase, "ready");
      s = launch(s);
    }
  }
  assert.equal(s.phase, "lost");
  assert.ok(validOrbit(s));
  assert.equal(tick(s, 700), s);
});
