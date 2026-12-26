import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
import { tvColors, tvRadius, tvSpace, TvText } from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

// More rows than this would shrink below what a sofa can read; the board has the rest.
const SUMMARY_ROWS = 6;

type RoundSummaryProps = {
  readonly questions: ReadonlyArray<PublicQuizQuestion>;
  readonly answers: ReadonlyArray<PublicQuizAnswer>;
};

const rightCount = (answers: ReadonlyArray<PublicQuizAnswer>, questionId: string) =>
  answers.filter((answer) => answer.questionId === questionId && answer.isCorrect).length;

const answerCount = (answers: ReadonlyArray<PublicQuizAnswer>, questionId: string) =>
  answers.filter((answer) => answer.questionId === questionId).length;

/** Once the round is over every answer is public, so the TV shows how each question went. */
export function RoundSummary({ questions, answers }: RoundSummaryProps) {
  return (
    <View style={styles.list}>
      {questions.slice(0, SUMMARY_ROWS).map((question, index) => (
        <View key={question.id} style={styles.row}>
          <TvText role="title-3" tone="subtle" style={styles.number}>
            {index + 1}
          </TvText>
          <TvText role="title-3" numberOfLines={1} style={styles.question}>
            {question.question}
          </TvText>
          <TvText role="title-3" tone="success">
            {rightCount(answers, question.id)} of {answerCount(answers, question.id)} right
          </TvText>
        </View>
      ))}
    </View>
  );
}

const NUMBER_WIDTH = 48;

const styles = StyleSheet.create({
  list: { gap: tvSpace(2) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tvSpace(4),
    paddingHorizontal: tvSpace(6),
    paddingVertical: tvSpace(4),
    borderRadius: tvRadius("xl"),
    backgroundColor: tvColors.surface,
  },
  number: { width: NUMBER_WIDTH, fontVariant: ["tabular-nums"] },
  question: { flex: 1 },
});
