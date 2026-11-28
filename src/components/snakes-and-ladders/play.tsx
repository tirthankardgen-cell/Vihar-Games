"use client";
import { LocalTable } from "@/components/local/table";
import { race } from "@/games/local/race";
const engine = race(false);
export default function Play() {
  return <LocalTable id="snakes-and-ladders" engine={engine} />;
}
