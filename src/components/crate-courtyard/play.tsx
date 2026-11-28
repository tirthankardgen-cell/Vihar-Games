"use client";
import { LocalTable } from "@/components/local/table";
import { market } from "@/games/crate-courtyard/engine";
export default function Play() {
  return <LocalTable id="crate-courtyard" engine={market} />;
}
