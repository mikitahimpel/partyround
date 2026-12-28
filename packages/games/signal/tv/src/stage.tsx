import { SignalView } from "@partyround/game-signal";
import {
  Arrive,
  FacePill,
  PlayerTokens,
  playerColor,
  PropMoment,
  seatName,
  stageColors,
  StagePicture,
  StageText,
  TimerPuck,
  type Seats,
  type TvStageProps,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";
import type { ImageRef } from "@partyround/game-core";

import { awardLine, guesserTokens, lockedLabel } from "@partyround/game-signal-display";
import { Candidates, Clues } from "./words.tsx";

type Sending = typeof SignalView.cases.Sending.Type;
type Revealing = typeof SignalView.cases.Revealing.Type;
type RoundOver = typeof SignalView.cases.RoundOver.Type;
type StageOf<View> = { readonly view: View; readonly seats: Seats; readonly now: number };

const PUCK_SIZE = 200;
const TOKEN_ROW_WIDTH = 1300;
const AWARD_HEIGHT = 84;
// The signal's picture stands where the timer stood while clues were coming in.
const TARGET_PICTURE = { width: 320, height: 240 };
const PICTURE_RADIUS = 28;

type HeadingProps = {
  readonly title: string;
  readonly detail: string;
  readonly endsAt?: number;
  readonly picture?: ImageRef | undefined;
  readonly now: number;
};

function Heading({ title, detail, endsAt, picture, now }: HeadingProps) {
  return (
    <View style={styles.heading}>
      <View style={styles.headingCopy}>
        <StageText role="headline" numberOfLines={2}>
          {title}
        </StageText>
        <StageText role="lead" color={stageColors.textMuted}>
          {detail}
        </StageText>
      </View>
      {endsAt !== undefined && <TimerPuck endsAt={endsAt} now={now} size={PUCK_SIZE} />}
      {picture !== undefined && (
        <StagePicture image={picture} style={[styles.picture, TARGET_PICTURE]} />
      )}
    </View>
  );
}

type GuesserRowProps = {
  readonly tokens: ReturnType<typeof guesserTokens>;
  readonly note: string;
};

function GuesserRow({ tokens, note }: GuesserRowProps) {
  return (
    <View style={styles.footer}>
      <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
      <StageText role="body" color={stageColors.textMuted}>
        {note}
      </StageText>
    </View>
  );
}

function SendingStage({ view, seats, now }: StageOf<Sending>) {
  const sender = seatName(seats, view.round.senderId);
  return (
    <View style={styles.stage}>
      <Heading
        title={`${sender} is picking clues`}
        detail="One of these words is the signal. Only the sender knows which."
        endsAt={view.deadline}
        now={now}
      />
      <Clues clues={[]} />
      <Candidates words={view.round.candidates} />
      <GuesserRow tokens={guesserTokens(view, seats)} note={`Waiting for ${sender}'s first clue`} />
    </View>
  );
}

function RevealingStage({ view, seats, now }: StageOf<Revealing>) {
  const tokens = guesserTokens(view, seats);
  return (
    <View style={styles.stage}>
      <Heading
        title="Which word is the signal?"
        detail="Lock in early for more points."
        endsAt={view.nextClueAt}
        now={now}
      />
      <Clues clues={view.clues} />
      <Candidates words={view.round.candidates} />
      <GuesserRow tokens={tokens} note={lockedLabel(tokens)} />
    </View>
  );
}

function Awards({ view, seats }: StageOf<RoundOver>) {
  const scored = view.awards.filter((award) => award.points > 0);
  if (scored.length === 0) {
    return (
      <StageText role="lead" color={stageColors.textMuted}>
        {awardLine(view, seats)}
      </StageText>
    );
  }
  return (
    <View style={styles.awards}>
      {scored.map((award, index) => (
        <Arrive key={award.playerId} delayMs={index * 80}>
          <FacePill
            edge={playerColor(seats, award.playerId)}
            radius={AWARD_HEIGHT / 2}
            style={styles.award}
          >
            <StageText role="chip" color={stageColors.ink}>
              {seatName(seats, award.playerId)}
            </StageText>
            <StageText role="chip" color={stageColors.gold} style={styles.points}>
              +{award.points}
            </StageText>
          </FacePill>
        </Arrive>
      ))}
    </View>
  );
}

function RoundOverStage(props: StageOf<RoundOver>) {
  const { view, now } = props;
  const target = view.round.candidates[view.targetIndex] ?? "";
  return (
    <View style={styles.stage}>
      <Heading
        title={`The signal was “${target}”`}
        detail="Points for every quick guess."
        picture={view.targetImage}
        now={now}
      />
      <Clues clues={view.clues} />
      <Candidates words={view.round.candidates} targetIndex={view.targetIndex} />
      <Awards {...props} />
    </View>
  );
}

export function SignalStage({ view, seats, now }: TvStageProps<SignalView>) {
  return SignalView.match(view, {
    Choosing: ({ deck }) => (
      <PropMoment
        prop="landing-how-run-round"
        title={`Deck: ${deck.title}`}
        detail="The host is dealing the first words."
      />
    ),
    Sending: (sending) => <SendingStage view={sending} seats={seats} now={now} />,
    Revealing: (revealing) => <RevealingStage view={revealing} seats={seats} now={now} />,
    RoundOver: (over) => <RoundOverStage view={over} seats={seats} now={now} />,
    GameOver: ({ deck }) => (
      <PropMoment
        prop="quiz-podium-stage-cutout"
        title="That’s the game"
        detail={`${deck.title}: final scores coming up.`}
      />
    ),
  });
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 24 },
  heading: { flexDirection: "row", alignItems: "center", gap: 40 },
  headingCopy: { flex: 1, gap: 12 },
  picture: { borderRadius: PICTURE_RADIUS },
  footer: {
    marginTop: "auto",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  awards: { marginTop: "auto", flexDirection: "row", gap: 18 },
  award: {
    height: AWARD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 30,
  },
  points: { fontWeight: "900" },
});
