import editionRules from "@/games/local/rules.json";
import { editions, isEdition, localModes } from "@/lib/catalog/editions";
import { NextResponse } from "next/server";
import { getGame } from "@/lib/catalog/registry";
import { unknownGameResponse } from "@/lib/api";
import { RULES_VERSION, ticTacToeModes, ticTacToeRules } from "@/games/tic-tac-toe/rules";
import { CHESS_RULES_VERSION, chessModes, chessRules } from "@/games/chess/rules";
import { CARROM_RULES_VERSION, carromModes, carromRules } from "@/games/carrom/rules";
import { PAPERWING_RULES_VERSION, paperwingModes, paperwingRules } from "@/games/paperwing/rules";
import { SUDOKU_RULES_VERSION, sudokuModes, sudokuRules } from "@/games/sudoku/rules";
import { MONSOON_RULES_VERSION, monsoonModes, monsoonRules } from "@/games/monsoon-blocks/rules";
import { DUNE_DASH_RULES_VERSION, duneDashModes, duneDashRules } from "@/games/dune-dash/rules";
import { SILK_RULES_VERSION, silkModes, silkRules } from "@/games/silk-trail/rules";
import { LANTERN_RULES_VERSION, lanternModes, lanternRules } from "@/games/lantern-logic/rules";
import { MOSAIC_RULES_VERSION, mosaicModes, mosaicRules } from "@/games/mosaic-shift/rules";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ gameId: string }> }) {
  const game = getGame((await params).gameId);
  if (!game) return unknownGameResponse();
  if (isEdition(game.id)) return NextResponse.json({ gameId: game.id, rulesVersion: "1.0.0", rules: [{ title: game.name, items: editionRules[game.id] }], availableModes: localModes(game.id), plannedModes: game.playerLimits.online ? ["online"] : [], presets: editions[game.id].presets });
  if (game.id === "lantern-logic") return NextResponse.json({ gameId: game.id, rulesVersion: LANTERN_RULES_VERSION, rules: lanternRules, availableModes: lanternModes, plannedModes: [], presets: ["small", "workshop", "festival"] });
  if (game.id === "mosaic-shift") return NextResponse.json({ gameId: game.id, rulesVersion: MOSAIC_RULES_VERSION, rules: mosaicRules, availableModes: mosaicModes, plannedModes: [], presets: ["miniature", "studio", "wall-panel"], boardSizes: [3, 4, 5] });
  if (game.id === "silk-trail") return NextResponse.json({ gameId: game.id, rulesVersion: SILK_RULES_VERSION, rules: silkRules, availableModes: silkModes, plannedModes: [], presets: ["calm", "flow", "swift"] });
  if (game.id === "monsoon-blocks") return NextResponse.json({ gameId: game.id, rulesVersion: MONSOON_RULES_VERSION, rules: monsoonRules, availableModes: monsoonModes, plannedModes: [], presets: ["standard", "practice"] });
  if (game.id === "dune-dash") return NextResponse.json({ gameId: game.id, rulesVersion: DUNE_DASH_RULES_VERSION, rules: duneDashRules, availableModes: duneDashModes, plannedModes: [], presets: ["endless", "practice"] });
  if (game.id === "sudoku") return NextResponse.json({ gameId: game.id, rulesVersion: SUDOKU_RULES_VERSION, rules: sudokuRules, availableModes: sudokuModes, plannedModes: [], presets: ["easy", "medium", "hard"] });
  if (game.id === "paperwing") return NextResponse.json({ gameId: game.id, rulesVersion: PAPERWING_RULES_VERSION, rules: paperwingRules, availableModes: paperwingModes, plannedModes: [], presets: ["standard", "practice"] });
  if (game.id === "carrom") return NextResponse.json({ gameId: game.id, rulesVersion: CARROM_RULES_VERSION, rules: carromRules, availableModes: carromModes, plannedModes: ["online"] });
  if (game.id === "chess") return NextResponse.json({ gameId: game.id, rulesVersion: CHESS_RULES_VERSION, rules: chessRules, availableModes: chessModes, plannedModes: ["online"] });
  if (game.id !== "tic-tac-toe") return NextResponse.json({ error: { code: "RULES_NOT_AVAILABLE", message: "The rules for this game are coming soon.", requestId: crypto.randomUUID() } }, { status: 404 });
  return NextResponse.json({ gameId: game.id, rulesVersion: RULES_VERSION, rules: ticTacToeRules, availableModes: ticTacToeModes, plannedModes: ["online"] });
}
