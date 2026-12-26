import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineTvGame } from "@partyround/tv-ui";

import { whoAmITvModel } from "./model.ts";
import { WhoAmIStage } from "./stage.tsx";

export const whoAmITv = defineTvGame<WhoAmIView>({ ...whoAmITvModel, Stage: WhoAmIStage });

export { whoAmITvModel };
