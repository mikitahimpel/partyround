import { QuizView } from "@partyround/game-quiz";
import {
  playerColor,
  PlayerChip,
  StageHeading,
  tvSpace,
  TvText,
  type Seats,
  type TvStageProps,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { tvModel } from "./board.ts";
import { Options } from "./options.tsx";
import { RoundSummary } from "./round-summary.tsx";

type Answering = typeof QuizView.cases.Answering.Type;
type RoundOver = typeof QuizView.cases.RoundOver.Type;

function Answered({
  answered,
  seats,
}: {
  readonly answered: ReadonlyArray<string>;
  readonly seats: Seats;
}) {
  return (
    <View style={styles.chips}>
      {seats.map((seat) => (
        <PlayerChip
          key={seat.playerId}
          name={seat.name}
          color={playerColor(seats, seat.playerId)}
          dimmed={!answered.includes(seat.playerId)}
        />
      ))}
    </View>
  );
}

function AnsweringStage({ view, seats }: { readonly view: Answering; readonly seats: Seats }) {
  const model = tvModel(view, seats);
  const question = model.currentQuestion;
  const answered = model.answeredPlayerIds;
  const kicker = `Question ${view.index + 1} of ${view.questions.length}`;
  return (
    <View style={styles.stage}>
      <StageHeading kicker={kicker} title={question?.question ?? ""} />
      {question && <Options question={question} />}
      <View style={styles.footer}>
        <TvText role="title-3" tone="muted">
          {answered.length} of {seats.length} answered
        </TvText>
        <Answered answered={answered} seats={seats} />
      </View>
    </View>
  );
}

function RoundOverStage({ view, seats }: { readonly view: RoundOver; readonly seats: Seats }) {
  const model = tvModel(view, seats);
  return (
    <View style={styles.stage}>
      <StageHeading kicker={`Round ${view.round}`} title="Round complete" />
      <RoundSummary questions={model.questions} answers={model.answers} />
    </View>
  );
}

export function QuizStage({ view, seats }: TvStageProps<QuizView>) {
  return QuizView.match(view, {
    Planning: ({ round }) => (
      <View style={styles.stage}>
        <StageHeading kicker={`Round ${round}`} title="The host is choosing questions" />
      </View>
    ),
    Answering: (answering) => <AnsweringStage view={answering} seats={seats} />,
    RoundOver: (over) => <RoundOverStage view={over} seats={seats} />,
  });
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: tvSpace(10) },
  footer: { marginTop: "auto", gap: tvSpace(3) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3) },
});
