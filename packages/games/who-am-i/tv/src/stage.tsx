import { WhoAmIView } from "@partyround/game-who-am-i";
import {
  seatName,
  StageHeading,
  tvSpace,
  TvText,
  type Seats,
  type TvStageProps,
} from "@partyround/tv-ui";
import { StyleSheet, View } from "react-native";

import { tvModel } from "./board.ts";
import { PairCard, RoleCard } from "./role-card.tsx";

type Guessing = typeof WhoAmIView.cases.Guessing.Type;

function WritingStage({ view, seats }: { readonly view: WhoAmIView; readonly seats: Seats }) {
  const model = tvModel(view, seats);
  return (
    <View style={styles.stage}>
      <StageHeading kicker={`Round ${view.round}`} title="Everyone writes a secret role" />
      <View style={styles.cards}>
        {model.roles.map((role) => (
          <PairCard
            key={role.createdTo}
            role={role}
            seats={seats}
            written={model.writers.includes(role.createdBy)}
          />
        ))}
      </View>
      <TvText role="title-2" tone="muted" style={styles.footer}>
        {model.writers.length} of {model.roles.length} written
      </TvText>
    </View>
  );
}

function GuessingStage({ view, seats }: { readonly view: Guessing; readonly seats: Seats }) {
  const model = tvModel(view, seats);
  const guesser = model.turnRole ? seatName(seats, model.turnRole.createdTo) : "Someone";
  const kicker = `Round ${view.round} · ${model.guessedCount} of ${model.roles.length} guessed`;
  return (
    <View style={styles.stage}>
      <StageHeading kicker={kicker} title={`${guesser} is guessing`} />
      <View style={styles.cards}>
        {model.roles.map((role) => (
          <RoleCard
            key={role.createdTo}
            role={role}
            seats={seats}
            isTurn={role === model.turnRole}
          />
        ))}
      </View>
    </View>
  );
}

function RevealStage({ view, seats }: { readonly view: WhoAmIView; readonly seats: Seats }) {
  const model = tvModel(view, seats);
  return (
    <View style={styles.stage}>
      <StageHeading kicker={`Round ${view.round} is over`} title="Every role revealed" />
      <View style={styles.cards}>
        {model.roles.map((role) => (
          <RoleCard key={role.createdTo} role={role} seats={seats} isTurn={false} />
        ))}
      </View>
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
  stage: { flex: 1, gap: tvSpace(6) },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: tvSpace(4) },
  footer: { marginTop: "auto" },
});
