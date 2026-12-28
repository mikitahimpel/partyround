import type { WhoAmIView } from "@partyround/game-who-am-i";
import { defineTvGame } from "@partyround/tvos-ui";

import { whoAmIDisplay } from "@partyround/display-who-am-i";
import { WhoAmIStage } from "./stage.tsx";

export const whoAmITv = defineTvGame<WhoAmIView>({ ...whoAmIDisplay, Stage: WhoAmIStage });
