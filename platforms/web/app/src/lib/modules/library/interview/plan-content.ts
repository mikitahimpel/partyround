import type { BoardPackContent } from "@partyround/game-board";
import type { QuizPackContent } from "@partyround/game-quiz";
import type { SignalPackContent } from "@partyround/game-signal";
import type { WhoAmIPackContent } from "@partyround/game-who-am-i";
import type { PackDraft } from "@partyround/protocol-library";

export type PlanContent =
  | { readonly gameId: "quiz"; readonly content: QuizPackContent }
  | { readonly gameId: "who-am-i"; readonly content: WhoAmIPackContent }
  | { readonly gameId: "signal"; readonly content: SignalPackContent }
  | { readonly gameId: "board"; readonly content: BoardPackContent };

// `PackDraft` types `content` as every game's content at once; a plan has already passed its own
// game's schema on the server, so its content is the one its `gameId` names.
export const planContent = (plan: PackDraft) =>
  ({ gameId: plan.gameId, content: plan.content }) as PlanContent;
