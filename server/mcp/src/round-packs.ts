import { Effect } from "effect";
import type { NightRound, PackDraftInput } from "@partyround/protocol-library";
import type { PackPictures, PackService } from "@partyround/server-library-contract";
import type { PackSummary, RoundInput } from "./library-tool-schemas";
import type { McpLinksShape } from "./mcp-links";
import { fromMcp, packSummary } from "./pack-tools";

/** A game with its saved pack, and the summary of a pack saved for it just now. */
export interface ResolvedRound {
  readonly round: NightRound;
  readonly saved: PackSummary | undefined;
}

const withSettings = (round: RoundInput) =>
  round.settings === undefined ? {} : { settings: round.settings };

/**
 * Turns a game as a tool names it (a saved pack, or a new pack inline) into a game with a
 * saved pack. A new pack's pictures are drawn and the pack is saved to the library first.
 */
export const makeRoundResolver = (
  packs: PackService["Service"],
  pictures: PackPictures["Service"],
  links: McpLinksShape,
) => {
  // The parameters already checked the new pack against its game, so the input is whole; the
  // cast only joins `gameId` back to the content it picked.
  const saveNewPack = (owner: string, round: Extract<RoundInput, { newPack: unknown }>) => {
    const input = { ...round.newPack, gameId: round.gameId } as PackDraftInput;
    return pictures.resolve(owner, input).pipe(
      Effect.flatMap((draft) => packs.create(owner, fromMcp(draft))),
      Effect.map((pack): ResolvedRound => ({
        round: { gameId: round.gameId, packId: pack.id, ...withSettings(round) } as NightRound,
        saved: packSummary(links, pack),
      })),
    );
  };

  return (owner: string, round: RoundInput) =>
    "newPack" in round
      ? saveNewPack(owner, round)
      : Effect.succeed<ResolvedRound>({ round: round as NightRound, saved: undefined });
};
