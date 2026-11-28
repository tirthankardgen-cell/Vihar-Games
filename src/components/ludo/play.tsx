"use client";
import { LocalTable } from "@/components/local/table";
import { race } from "@/games/local/race";
const engine = race(true);
export default function Play() {
  return <LocalTable id="ludo" engine={engine} />;
}
