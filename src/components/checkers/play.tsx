"use client";
import { LocalTable } from "@/components/local/table";
import { strategy } from "@/games/local/strategy";
const engine = strategy("checkers");
export default function Play() {
  return <LocalTable id="checkers" engine={engine} />;
}
