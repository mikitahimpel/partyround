import { defineBigScreen } from "@partyround/game-sdk/screen";
import type { QuizView } from "../view";
import { quizDemo } from "./demo";
import { quizEyebrow, quizPicturesAhead, quizScreen } from "./screen";
import { quizStandings } from "./standings";

export const quizBigScreen = defineBigScreen<QuizView>({
  title: "Quiz",
  eyebrow: quizEyebrow,
  screen: quizScreen,
  standings: quizStandings,
  picturesAhead: quizPicturesAhead,
  demo: quizDemo,
});
