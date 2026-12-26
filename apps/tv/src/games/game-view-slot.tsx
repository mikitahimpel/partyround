import type { Seat } from "../display/display-model.ts";
import { GameView } from "./game-view.ts";
import { QuizDisplay } from "./quiz/quiz-display.tsx";
import { WhoAmIDisplay } from "./who-am-i/who-am-i-display.tsx";

type GameViewSlotProps = {
  readonly game: GameView;
  readonly seats: ReadonlyArray<Seat>;
};

/** Each game draws its own public view here; a new game adds one case. */
export function GameViewSlot({ game, seats }: GameViewSlotProps) {
  return GameView.match(game, {
    Quiz: ({ view }) => <QuizDisplay view={view} seats={seats} />,
    WhoAmI: ({ view }) => <WhoAmIDisplay view={view} seats={seats} />,
  });
}
