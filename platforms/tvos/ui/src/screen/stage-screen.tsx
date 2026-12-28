import { StageScreen } from "@partyround/game-sdk/screen";
import type { Seats } from "@partyround/display-model";

import { PropMoment } from "../stage/prop-moment.tsx";
import { PlayScreen, ResultsScreen } from "./play.tsx";
import { ShowcaseScreen } from "./showcase.tsx";

type StageScreenViewProps = {
  readonly screen: StageScreen;
  readonly seats: Seats;
  readonly now: number;
};

/** Draws any game's moment from the screen primitives; no game has a view of its own. */
export function StageScreenView({ screen, seats, now }: StageScreenViewProps) {
  return StageScreen.$match(screen, {
    Moment: ({ prop, title, detail }) => <PropMoment prop={prop} title={title} detail={detail} />,
    Play: (play) => <PlayScreen screen={play} seats={seats} now={now} />,
    Showcase: (showcase) => <ShowcaseScreen screen={showcase} seats={seats} />,
    Results: (results) => <ResultsScreen screen={results} seats={seats} now={now} />,
  });
}
