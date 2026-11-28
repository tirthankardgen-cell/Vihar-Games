"use client";
import { LocalTable } from "@/components/local/table";
import { strategy } from "@/games/local/strategy";
const engine = strategy("connect-four");
export default function Play() {
  return <LocalTable id="connect-four" engine={engine} />;
}
