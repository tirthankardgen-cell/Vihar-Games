"use client";
import { LocalTable } from "@/components/local/table";
import { tide } from "@/games/tide-turn/engine";
export default function Play() {
  return <LocalTable id="tide-turn" engine={tide} />;
}
