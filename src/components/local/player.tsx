"use client";
import dynamic from "next/dynamic";
import type { EditionId } from "@/lib/catalog/editions";
const players = {
  "connect-four": dynamic(() => import("@/components/connect-four/play")),
  checkers: dynamic(() => import("@/components/checkers/play")),
  reversi: dynamic(() => import("@/components/reversi/play")),
  billiards: dynamic(() => import("@/components/billiards/play")),
  ludo: dynamic(() => import("@/components/ludo/play")),
  "snakes-and-ladders": dynamic(
    () => import("@/components/snakes-and-ladders/play"),
  ),
  minesweeper: dynamic(() => import("@/components/minesweeper/play")),
  "memory-match": dynamic(() => import("@/components/memory-match/play")),
  "prism-paths": dynamic(() => import("@/components/prism-paths/play")),
  "crate-courtyard": dynamic(() => import("@/components/crate-courtyard/play")),
  "tide-turn": dynamic(() => import("@/components/tide-turn/play")),
  "pebble-solitaire": dynamic(
    () => import("@/components/pebble-solitaire/play"),
  ),
  "rangoli-loops": dynamic(() => import("@/components/rangoli-loops/play")),
  "orbit-breaker": dynamic(() => import("@/components/orbit-breaker/play")),
};
export function Player({ id }: { id: EditionId }) {
  const Game = players[id];
  return <Game key={id} />;
}
