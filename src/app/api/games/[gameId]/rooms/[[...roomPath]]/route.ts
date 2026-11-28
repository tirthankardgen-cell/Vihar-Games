import { NextResponse } from "next/server";
import { getGame } from "@/lib/catalog/registry";
import { unknownGameResponse } from "@/lib/api";

async function rooms(_request: Request, {params}:{params:Promise<{gameId:string}>}) {
  const game=getGame((await params).gameId);
  if(!game)return unknownGameResponse();
  const solo=game.playerLimits.online===null;
  return NextResponse.json({error:{
    code:solo?"MODE_NOT_SUPPORTED":"ROOMS_COMING_SOON",
    message:solo?`${game.name} is a local solo game.`:"Private rooms are coming soon. Choose a local game to play.",
    requestId:crypto.randomUUID()
  }},{status:solo?422:501,headers:{"Cache-Control":"no-store"}});
}
export const GET=rooms;
export const POST=rooms;
export const PUT=rooms;
export const PATCH=rooms;
export const DELETE=rooms;
