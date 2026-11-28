"use client";
import { LocalTable } from "@/components/local/table";
import { strategy } from "@/games/local/strategy";
const engine = strategy("reversi");
export default function Play() {
  return <LocalTable id="reversi" engine={engine} />;
}
