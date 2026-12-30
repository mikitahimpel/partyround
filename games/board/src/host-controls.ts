import {
  gridCellKey,
  hostGameStep,
  type HostControl,
  type HostControls,
  type HostPick,
  primaryControl,
  secondaryControl,
  waitingOn,
} from "@partyround/game-sdk";
import type { Localized } from "@partyround/schema";
import { BoardAction } from "./schema/action";
import type { BoardView, PublicBoard } from "./view/view-schema";

// The host presents and judges. The big screen never carries an answer, so judging from a TV
// leaves the answer itself to the host's phone; the buttons only send the verdict.

const START = { en: "Start the game", ru: "Начать игру" };
const END_ROUND = { en: "End the round", ru: "Закончить раунд" };
const END_ROUND_CONFIRM = {
  title: { en: "End this round?", ru: "Закончить раунд?" },
  message: {
    en: "The questions left on the board are skipped.",
    ru: "Оставшиеся на табло вопросы пропадут.",
  },
  action: END_ROUND,
};
const REVEAL = { en: "Show the answer", ru: "Показать ответ" };
const CORRECT = { en: "Correct", ru: "Верно" };
const WRONG = { en: "Wrong", ru: "Неверно" };
const CONTINUE = { en: "Continue", ru: "Дальше" };
const PLAY_AGAIN = { en: "Play again", ru: "Сыграть ещё" };

const GIFTING = {
  en: "The player in control gives the question away on their phone",
  ru: "Игрок у табло отдаёт вопрос с телефона",
};
const BIDDING = { en: "Players bid on their phones", ru: "Игроки делают ставки на телефонах" };
const READING = { en: "Read the question out", ru: "Прочитайте вопрос" };
const BUZZING = { en: "Players buzz in on their phones", ru: "Игроки жмут кнопку на телефонах" };
const WAGERS = {
  en: "Finalists place their wagers on their phones",
  ru: "Финалисты делают ставки на телефонах",
};
const ANSWERS = {
  en: "Finalists write their answers on their phones",
  ru: "Финалисты пишут ответы на телефонах",
};

const step = hostGameStep<BoardAction>;

const reveal = (emphasis: "primary" | "secondary"): HostControl<BoardAction> =>
  emphasis === "primary"
    ? primaryControl("reveal", REVEAL, step(BoardAction.cases.Reveal.make({})))
    : secondaryControl("reveal", REVEAL, step(BoardAction.cases.Reveal.make({})));

const verdicts = (
  judge: (correct: boolean) => BoardAction,
): ReadonlyArray<HostControl<BoardAction>> => [
  primaryControl("correct", CORRECT, step(judge(true))),
  secondaryControl("wrong", WRONG, step(judge(false))),
];

const cellLabel = (title: string, value: number): Localized => ({
  en: `${title} for ${value}`,
  ru: `${title} за ${value}`,
});

/** Every unplayed cell, picked on the board itself. */
const cellPicks = (board: PublicBoard): ReadonlyArray<HostPick<BoardAction>> =>
  board.themes.flatMap((theme, column) =>
    theme.cells.flatMap((cell, row) =>
      cell.played
        ? []
        : [
            {
              key: gridCellKey(column, row),
              label: cellLabel(theme.title, cell.value),
              step: step(BoardAction.cases.PickCell.make({ theme: column, row })),
            },
          ],
    ),
  );

const controls = (
  actions: ReadonlyArray<HostControl<BoardAction>>,
  note: Localized | null = null,
): HostControls<BoardAction> => ({ actions, picks: [], note });

/** What the host can do in each moment, from a TV linked to them or their phone. */
export const boardHostControls = (view: BoardView): HostControls<BoardAction> => {
  switch (view._tag) {
    case "Setup":
      return controls([primaryControl("start", START, step(BoardAction.cases.Begin.make({})))]);
    case "Picking":
      return {
        actions: [
          secondaryControl(
            "end-round",
            END_ROUND,
            step(BoardAction.cases.EndRound.make({})),
            END_ROUND_CONFIRM,
          ),
        ],
        picks: cellPicks(view.board),
        note: null,
      };
    case "Gifting":
      return waitingOn(GIFTING);
    case "Bidding":
      return waitingOn(BIDDING);
    case "Reading":
      return controls([reveal("secondary")], READING);
    case "Buzzing":
      return controls([reveal("secondary")], BUZZING);
    case "Answering":
      return controls(verdicts((correct) => BoardAction.cases.Judge.make({ correct })));
    case "Unanswered":
      return controls([reveal("primary")]);
    case "Revealed":
      return controls([
        primaryControl("continue", CONTINUE, step(BoardAction.cases.Continue.make({}))),
      ]);
    case "FinalWagers":
      return waitingOn(WAGERS);
    case "FinalAnswers":
      return waitingOn(ANSWERS);
    case "FinalJudging":
      return controls(verdicts((correct) => BoardAction.cases.JudgeFinal.make({ correct })));
    case "GameOver":
      return controls([
        primaryControl("play-again", PLAY_AGAIN, step(BoardAction.cases.PlayAgain.make({}))),
      ]);
  }
};
