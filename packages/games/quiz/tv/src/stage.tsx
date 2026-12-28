import { QuizView } from "@partyround/game-quiz";
import {
  boardRows,
  PlayerTokens,
  Prop,
  PropMoment,
  rankedRows,
  stageColors,
  StageText,
  StagePicture,
  StandingPill,
  TimerPuck,
  type TvStageProps,
  usePreloadPictures,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import {
  quizBoard,
  watcherModel,
  answerTokens,
  lockedInLabel,
  hasPictureOptions,
  questionTextRole,
  rightLabel,
  upcomingStagePictures,
} from "@partyround/game-quiz-display";
import { Options } from "./options.tsx";

type Answering = typeof QuizView.cases.Answering.Type;
type RoundOver = typeof QuizView.cases.RoundOver.Type;

const CARD_STACK_BOX = { width: 380, height: 380 };
// Picture answers need the height: the question row gives up a third of its own.
const COMPACT_STACK_BOX = { width: 260, height: 260 };
const QUESTION_PICTURE = { width: 400, height: 300 };
const COMPACT_QUESTION_PICTURE = { width: 320, height: 240 };
const PICTURE_RADIUS = 32;
const PUCK_SIZE = 260;
// Room for the tokens beside the "locked in" note at the bottom of the frame.
const TOKEN_ROW_WIDTH = 1300;
const NUMBER_SIZE = 96;
const TOTAL_SIZE = 36;
const NUMBER_INK = "#1d3a3c";
const SUMMARY_ROWS = 4;
const SUMMARY_STACK_BOX = { width: 240, height: 240 };
const STANDING_ROWS = 5;
const STANDING_HEIGHT = 84;

function QuestionNumber({ index, total }: { readonly index: number; readonly total: number }) {
  return (
    <View style={styles.number}>
      <StageText role="hero" color={NUMBER_INK} style={styles.numberMain}>
        {index + 1}
      </StageText>
      <StageText role="label" color={NUMBER_INK} style={styles.numberTotal}>
        /{total}
      </StageText>
    </View>
  );
}

function AnsweringStage({ view, seats, now, timerEndsAt }: TvStageProps<Answering>) {
  const question = watcherModel(view, seats).currentQuestion;
  const tokens = answerTokens(view, seats);
  const compact = question !== undefined && hasPictureOptions(question);
  usePreloadPictures(upcomingStagePictures(view));
  return (
    <View style={styles.stage}>
      <View style={styles.questionRow}>
        <Prop
          name="question-card-stack"
          box={compact ? COMPACT_STACK_BOX : CARD_STACK_BOX}
          style={styles.cardStack}
        >
          <QuestionNumber index={view.index} total={view.questions.length} />
        </Prop>
        <StageText
          role={questionTextRole(question)}
          numberOfLines={3}
          shrinkTo={0.7}
          style={styles.question}
        >
          {question?.question ?? ""}
        </StageText>
        {question?.image !== undefined && (
          <StagePicture
            image={question.image}
            style={[styles.questionPicture, compact ? COMPACT_QUESTION_PICTURE : QUESTION_PICTURE]}
          />
        )}
        {timerEndsAt !== null && <TimerPuck endsAt={timerEndsAt} now={now} size={PUCK_SIZE} />}
      </View>
      {question !== undefined && <Options question={question} />}
      <View style={styles.footer}>
        <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
        <StageText role="body" color={stageColors.textMuted}>
          {lockedInLabel(tokens)}
        </StageText>
      </View>
    </View>
  );
}

function QuestionResult({ view, seats, index }: TvStageProps<RoundOver> & { index: number }) {
  const question = view.questions[index];
  if (question === undefined) {
    return null;
  }
  return (
    <View style={styles.result}>
      <StageText role="label" color={stageColors.gold} style={styles.resultNumber}>
        {index + 1}
      </StageText>
      <StageText role="body" numberOfLines={1} style={styles.resultQuestion}>
        {question.question}
      </StageText>
      <StageText role="body" color={stageColors.live}>
        {rightLabel(view, question.id, seats.length)}
      </StageText>
    </View>
  );
}

function RoundOverStage(props: TvStageProps<RoundOver>) {
  const { view, seats } = props;
  const standings = rankedRows(boardRows(quizBoard(view, seats))).slice(0, STANDING_ROWS);
  const shown = Math.min(view.questions.length, SUMMARY_ROWS);
  return (
    <View style={styles.roundOver}>
      <View style={styles.summary}>
        <View style={styles.summaryHead}>
          <Prop name="question-card-stack" box={SUMMARY_STACK_BOX} />
          <StageText role="headline" style={styles.question}>
            Round {view.round} complete
          </StageText>
        </View>
        <View style={styles.results}>
          {Array.from({ length: shown }, (_, index) => (
            <QuestionResult key={index} {...props} index={index} />
          ))}
        </View>
      </View>
      <View style={styles.standings}>
        {standings.map((row) => (
          <StandingPill key={row.id} row={row} height={STANDING_HEIGHT} />
        ))}
      </View>
    </View>
  );
}

export function QuizStage(props: TvStageProps<QuizView>) {
  return QuizView.match(props.view, {
    Planning: () => (
      <PropMoment
        prop="question-card-stack"
        title="The host is choosing questions"
        detail="Phones at the ready: the first question lands here."
      />
    ),
    Answering: (view) => <AnsweringStage {...props} view={view} />,
    RoundOver: (view) => <RoundOverStage {...props} view={view} />,
  });
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 18 },
  questionRow: { flexDirection: "row", alignItems: "center", gap: 24 },
  cardStack: { marginLeft: -30 },
  number: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  numberMain: { fontSize: NUMBER_SIZE, lineHeight: NUMBER_SIZE, fontWeight: "900" },
  numberTotal: { fontSize: TOTAL_SIZE, lineHeight: TOTAL_SIZE },
  question: { flex: 1 },
  questionPicture: { borderRadius: PICTURE_RADIUS },
  footer: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  roundOver: { flex: 1, flexDirection: "row", alignItems: "center", gap: 64 },
  summary: { flex: 1, gap: 40 },
  summaryHead: { flexDirection: "row", alignItems: "center", gap: 32 },
  results: { gap: 16 },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    paddingHorizontal: 32,
    paddingVertical: 24,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: stageColors.cardBorder,
    backgroundColor: stageColors.card,
  },
  resultNumber: { width: 40, fontWeight: "900" },
  resultQuestion: { flex: 1 },
  standings: { width: 520, gap: 16 },
});
