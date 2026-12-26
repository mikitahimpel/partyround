import { Data } from "effect";
import type { GameModeId } from "@partyround/schema";

export class RoomKey extends Data.Class<{
  readonly roomCode: string;
  readonly mode: GameModeId;
  readonly playerId: string;
  readonly token: string | null;
}> {}
