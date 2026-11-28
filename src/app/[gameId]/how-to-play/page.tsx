import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGame } from "@/lib/catalog/registry";
import { isEdition } from "@/lib/catalog/editions";
import { Rules } from "@/components/local/pages";
type Props = { params: Promise<{ gameId: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = getGame((await params).gameId);
  if (!game) notFound();
  return { title: game.name + " rules", description: game.description, alternates: { canonical: `/${game.id}/how-to-play` } };
}
export default async function Page({ params }: Props) {
  const id = (await params).gameId;
  if (!isEdition(id)) notFound();
  return <Rules id={id} />;
}
