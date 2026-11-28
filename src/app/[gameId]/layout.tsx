import { isEdition } from "@/lib/catalog/editions";
import { games } from "@/lib/catalog/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return games.filter((game) => isEdition(game.id)).map((game) => ({ gameId: game.id }));
}

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return children;
}
