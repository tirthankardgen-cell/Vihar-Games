"use client";
import { LocalTable } from "@/components/local/table";
import { memory } from "@/games/memory-match/engine";
export default function Play() {
  return <LocalTable id="memory-match" engine={memory} />;
}
