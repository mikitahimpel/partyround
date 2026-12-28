import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineTvGame } from "@partyround/tv-ui";

import { whoAmIDisplay } from "@partyround/game-who-am-i-display";
import { WhoAmIStage } from "./stage.tsx";

export const whoAmITv = defineTvGame<WhoAmIView>({ ...whoAmIDisplay, Stage: WhoAmIStage });
