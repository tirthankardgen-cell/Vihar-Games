"use client";
import { LocalTable } from "@/components/local/table";
import { pebble } from "@/games/pebble-solitaire/engine";
export default function Play() {
  return <LocalTable id="pebble-solitaire" engine={pebble} />;
}
