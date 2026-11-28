"use client";
import { LocalTable } from "@/components/local/table";
import { minesweeper } from "@/games/minesweeper/engine";
export default function Play() {
  return <LocalTable id="minesweeper" engine={minesweeper} />;
}
