import { WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import {
  Arrive,
  PlayerTokens,
  Prop,
  seatName,
  stageColors,
  StageCard,
  StageText,
  type Seats,
  type TvStageProps,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { watcherModel, writerTokens, writtenLabel } from "@partyround/game-who-am-i-display";
import { PairCard, RoleCard } from "./role-card.tsx";

type Guessing = typeof WhoAmIView.cases.Guessing.Type;

const CARD_WIDTH = 640;
const STAGE_PROP_BOX = { width: 560, height: 520 };
const TOKEN_PROP_BOX = { width: 400, height: 380 };
const TOKEN_ROW_WIDTH = 1300;
// Three role cards a row: up to twelve players still fit the frame in four rows.
const CARD_BASIS = "31%";
const PAIR_BASIS = "47%";
const ARRIVE_STAGGER_MS = 50;

function WritingStage({ view, seats }: { readonly view: WhoAmIView; readonly seats: Seats }) {
  const model = watcherModel(view, seats);
  const tokens = writerTokens(view, seats);
  return (
    <View style={styles.stage}>
      <View style={styles.top}>
        <StageCard style={styles.card}>
          <Prop name="who-am-i-stage-cutout" box={STAGE_PROP_BOX} />
        </StageCard>
        <View style={styles.copy}>
          <StageText role="headline">Everyone writes a secret role</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            Pick a famous name for the player shown. They will have to guess it.
          </StageText>
          <View style={styles.grid}>
            {model.roles.map((role, index) => (
              <Arrive
                key={role.createdTo}
                delayMs={index * ARRIVE_STAGGER_MS}
                style={{ flexBasis: PAIR_BASIS }}
              >
                <PairCard
                  role={role}
                  seats={seats}
                  written={model.writers.includes(role.createdBy)}
                />
              </Arrive>
            ))}
          </View>
        </View>
      </View>
      <View style={styles.footer}>
        <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
        <StageText role="body" color={stageColors.textMuted}>
          {writtenLabel(tokens)}
        </StageText>
      </View>
    </View>
  );
}

type RoleGridProps = {
  readonly view: WhoAmIView;
  readonly seats: Seats;
  readonly turn: Role | undefined;
};

function RoleGrid({ view, seats, turn }: RoleGridProps) {
  const model = watcherModel(view, seats);
  return (
    <View style={styles.grid}>
      {model.roles.map((role, index) => (
        <Arrive key={role.createdTo} delayMs={index * ARRIVE_STAGGER_MS} style={styles.cell}>
          <RoleCard role={role} seats={seats} isTurn={role === turn} />
        </Arrive>
      ))}
    </View>
  );
}

function GuessingStage({ view, seats }: { readonly view: Guessing; readonly seats: Seats }) {
  const model = watcherModel(view, seats);
  const guesser = model.turnRole ? seatName(seats, model.turnRole.createdTo) : "Someone";
  return (
    <View style={styles.stage}>
      <View style={styles.hero}>
        <Prop name="mystery-role-token" box={TOKEN_PROP_BOX} />
        <View style={styles.copy}>
          <StageText role="hero">{guesser} is guessing</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            Yes-or-no questions only. Everyone else knows the answer.
          </StageText>
        </View>
      </View>
      <RoleGrid view={view} seats={seats} turn={model.turnRole} />
    </View>
  );
}

function RevealStage({ view, seats }: { readonly view: WhoAmIView; readonly seats: Seats }) {
  return (
    <View style={styles.stage}>
      <View style={styles.hero}>
        <Prop name="who-am-i-stage-cutout" box={TOKEN_PROP_BOX} />
        <View style={styles.copy}>
          <StageText role="hero">Every role revealed</StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            Round {view.round} is over. Who saw theirs coming?
          </StageText>
        </View>
      </View>
      <RoleGrid view={view} seats={seats} turn={undefined} />
    </View>
  );
}

export function WhoAmIStage({ view, seats }: TvStageProps<WhoAmIView>) {
  return WhoAmIView.match(view, {
    Writing: (writing) => <WritingStage view={writing} seats={seats} />,
    Guessing: (guessing) => <GuessingStage view={guessing} seats={seats} />,
    RoundOver: (over) => <RevealStage view={over} seats={seats} />,
  });
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 32 },
  top: { flex: 1, flexDirection: "row", gap: 48 },
  card: { width: CARD_WIDTH },
  copy: { flex: 1, justifyContent: "center", gap: 24 },
  hero: { flexDirection: "row", alignItems: "center", gap: 48 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  cell: { flexBasis: CARD_BASIS, flexGrow: 0 },
  footer: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
});
