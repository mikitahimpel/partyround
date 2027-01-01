import { defineBigScreen } from "@partyround/game-sdk/screen";
import { quizHostControls } from "../host-controls";
import type { QuizView } from "../view";
import { quizDemo } from "./demo";
import {
  quizEyebrow,
  quizPicturesAhead,
  quizReviewCount,
  quizReviewEyebrow,
  quizReviewScreen,
  quizScreen,
  quizTitle,
} from "./screen";
import { quizStandings } from "./standings";

export const quizBigScreen = defineBigScreen<QuizView>({
  title: quizTitle,
  eyebrow: quizEyebrow,
  screen: quizScreen,
  standings: quizStandings,
  picturesAhead: quizPicturesAhead,
  demo: quizDemo,
  host: quizHostControls,
  review: { count: quizReviewCount, eyebrow: quizReviewEyebrow, screen: quizReviewScreen },
});
