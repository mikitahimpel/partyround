import { QuizView } from "@partyround/game-quiz";
import { StyleSheet, View } from "react-native";

import type { Seat } from "../../display/display-model.ts";
import { playerColor, tvColors, tvRadius, tvSpace } from "../../theme/index.ts";
import { PlayerChip } from "../../ui/player-chip.tsx";
import { TvText } from "../../ui/tv-text.tsx";
import { answeredPlayerIds, currentQuestion, optionKey } from "./quiz-progress.ts";

type Answering = Extract<QuizView, { readonly _tag: "Answering" }>;
type Seats = ReadonlyArray<Seat>;

const KEY_SIZE = 72;

function Options({ view }: { readonly view: Answering }) {
  const options = currentQuestion(view)?.options ?? [];
  return (
    <View style={styles.grid}>
      {options.map((option, position) => (
        <View key={option.id} style={styles.option}>
          <View style={styles.key}>
            <TvText role="title-2">{optionKey(position)}</TvText>
          </View>
          <TvText role="title-1" numberOfLines={2} style={styles.optionText}>
            {option.label}
          </TvText>
        </View>
      ))}
    </View>
  );
}

function Answered({ view, seats }: { readonly view: Answering; readonly seats: Seats }) {
  const answered = answeredPlayerIds(view);
  return (
    <View style={styles.answered}>
      <TvText role="title-3" tone="muted">
        {answered.size} of {seats.length} answered
      </TvText>
      <View style={styles.chips}>
        {seats.map((seat) => (
          <PlayerChip
            key={seat.playerId}
            name={seat.name}
            color={playerColor(seats, seat.playerId)}
            dimmed={!answered.has(seat.playerId)}
          />
        ))}
      </View>
    </View>
  );
}

function AnsweringView({ view, seats }: { readonly view: Answering; readonly seats: Seats }) {
  return (
    <View style={styles.root}>
      <TvText role="title-3" tone="subtle">
        Question {view.index + 1} of {view.questions.length}
      </TvText>
      <TvText role="display" style={styles.question}>
        {currentQuestion(view)?.question}
      </TvText>
      <Options view={view} />
      <Answered view={view} seats={seats} />
    </View>
  );
}

function Notice({ title, detail }: { readonly title: string; readonly detail: string }) {
  return (
    <View style={styles.root}>
      <TvText role="display">{title}</TvText>
      <TvText role="title-2" tone="muted">
        {detail}
      </TvText>
    </View>
  );
}

export function QuizDisplay({ view, seats }: { readonly view: QuizView; readonly seats: Seats }) {
  return QuizView.match(view, {
    Planning: ({ round }) => (
      <Notice title={`Round ${round}`} detail="The host is picking questions" />
    ),
    Answering: (answering) => <AnsweringView view={answering} seats={seats} />,
    RoundOver: ({ round, questions, answers }) => (
      <Notice
        title={`Round ${round} complete`}
        detail={`${questions.length} questions · ${answers.length} answers`}
      />
    ),
  });
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: tvSpace(6), justifyContent: "center" },
  question: { maxWidth: "85%" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(4) },
  option: {
    flexBasis: "48%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(5),
    padding: tvSpace(5),
    borderRadius: tvRadius("2xl"),
    backgroundColor: tvColors.surface,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: tvRadius("lg"),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tvColors.fill,
  },
  optionText: { flex: 1 },
  answered: { gap: tvSpace(3) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3) },
});
