"use client";
import { LocalTable } from "@/components/local/table";
import { prism } from "@/games/prism-paths/engine";
export default function Play() {
  return <LocalTable id="prism-paths" engine={prism} />;
}
