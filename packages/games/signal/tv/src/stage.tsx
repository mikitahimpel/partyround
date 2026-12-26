import { CLUES_PER_ROUND, SignalView } from "@partyround/game-signal";
import {
  clockLabel,
  playerColor,
  PlayerChip,
  secondsUntil,
  seatName,
  StageHeading,
  tvSpace,
  TvText,
  type Seats,
  type TvStageProps,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { Candidates, Clues } from "./words.tsx";

type Sending = typeof SignalView.cases.Sending.Type;
type Revealing = typeof SignalView.cases.Revealing.Type;
type RoundOver = typeof SignalView.cases.RoundOver.Type;
type StageOf<View> = { readonly view: View; readonly seats: Seats; readonly now: number };

const roundKicker = (round: Sending["round"]) => `Round ${round.number} of ${round.totalRounds}`;

function SendingStage({ view, seats, now }: StageOf<Sending>) {
  const sender = seatName(seats, view.round.senderId);
  return (
    <View style={styles.stage}>
      <StageHeading kicker={roundKicker(view.round)} title={`${sender} is picking clues`} />
      <Candidates words={view.round.candidates} />
      <TvText role="title-2" tone="muted" style={styles.footer}>
        Clues in {clockLabel(secondsUntil(view.deadline, now))} at the latest
      </TvText>
    </View>
  );
}

function Locks({ view, seats }: { readonly view: Revealing; readonly seats: Seats }) {
  return (
    <View style={styles.chips}>
      {view.locks.map((lock) => (
        <PlayerChip
          key={lock.playerId}
          name={`${seatName(seats, lock.playerId)} · clue ${lock.afterClue}`}
          color={playerColor(seats, lock.playerId)}
        />
      ))}
    </View>
  );
}

function RevealingStage({ view, seats, now }: StageOf<Revealing>) {
  const kicker = `${roundKicker(view.round)} · clue ${view.shown} of ${CLUES_PER_ROUND}`;
  const next = view.shown < CLUES_PER_ROUND ? "Next clue" : "Answer";
  return (
    <View style={styles.stage}>
      <StageHeading kicker={kicker} title="Which word is the signal?" />
      <Clues clues={view.clues} />
      <Candidates words={view.round.candidates} />
      <View style={styles.footer}>
        <TvText role="title-3" tone="muted">
          {view.locks.length} locked in · {next} in {clockLabel(secondsUntil(view.nextClueAt, now))}
        </TvText>
        <Locks view={view} seats={seats} />
      </View>
    </View>
  );
}

function awardLine(view: RoundOver, seats: Seats): string {
  const scored = view.awards.filter((award) => award.points > 0);
  if (scored.length === 0) {
    return "Nobody found it this time";
  }
  return scored.map((award) => `${seatName(seats, award.playerId)} +${award.points}`).join(" · ");
}

function RoundOverStage({ view, seats }: StageOf<RoundOver>) {
  const target = view.round.candidates[view.targetIndex] ?? "";
  return (
    <View style={styles.stage}>
      <StageHeading kicker={roundKicker(view.round)} title={`The signal was “${target}”`} />
      <Clues clues={view.clues} />
      <Candidates words={view.round.candidates} targetIndex={view.targetIndex} />
      <TvText role="title-2" tone="success" style={styles.footer}>
        {awardLine(view, seats)}
      </TvText>
    </View>
  );
}

export function SignalStage({ view, seats, now }: TvStageProps<SignalView>) {
  return SignalView.match(view, {
    Choosing: ({ deck }) => (
      <View style={styles.stage}>
        <StageHeading kicker="Signal" title={`Deck: ${deck.title}`} />
      </View>
    ),
    Sending: (sending) => <SendingStage view={sending} seats={seats} now={now} />,
    Revealing: (revealing) => <RevealingStage view={revealing} seats={seats} now={now} />,
    RoundOver: (over) => <RoundOverStage view={over} seats={seats} now={now} />,
    GameOver: ({ deck }) => (
      <View style={styles.stage}>
        <StageHeading kicker={deck.title} title="That’s the game" />
      </View>
    ),
  });
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: tvSpace(8) },
  footer: { marginTop: "auto", gap: tvSpace(3) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(3) },
});
