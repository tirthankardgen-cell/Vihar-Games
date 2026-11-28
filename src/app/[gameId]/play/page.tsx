import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGame } from "@/lib/catalog/registry";
import { isEdition } from "@/lib/catalog/editions";
import { Player } from "@/components/local/player";
type Props = { params: Promise<{ gameId: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = getGame((await params).gameId);
  if (!game) notFound();
  return { title: "Play " + game.name, description: game.description, robots: { index: false, follow: true } };
}
export default async function Page({ params }: Props) {
  const id = (await params).gameId;
  if (!isEdition(id)) notFound();
  return <Player id={id} />;
}
