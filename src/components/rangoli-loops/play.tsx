"use client";
import { LocalTable } from "@/components/local/table";
import { rangoli } from "@/games/rangoli-loops/engine";
export default function Play() {
  return <LocalTable id="rangoli-loops" engine={rangoli} />;
}
