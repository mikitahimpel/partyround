import type { StageScreen } from "@partyround/game-sdk/screen";
import { stageColors, type Seats } from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { Prop } from "../props/prop.tsx";
import { StageCard } from "../stage/stage-card.tsx";
import { StageText } from "../stage/stage-text.tsx";
import { FooterRow } from "./footer.tsx";
import { People } from "./people.tsx";

type Showcase = Extract<StageScreen, { readonly _tag: "Showcase" }>;

const CARD_WIDTH = 640;
const PROP_BOX = { width: 560, height: 520 };
// A showcase title is one line beside the card; a long one shrinks a little rather than leave a
// word alone on a second line.
const TITLE_SHRINK = 0.75;

/** A prop on its card beside a title, a line and the players' pills; a footer under both. */
export function ShowcaseScreen({ screen, seats }: { screen: Showcase; seats: Seats }) {
  return (
    <View style={styles.stage}>
      <View style={styles.top}>
        <StageCard style={styles.card}>
          <Prop name={screen.prop} box={PROP_BOX} />
        </StageCard>
        <View style={styles.copy}>
          <StageText role="headline" numberOfLines={1} shrinkTo={TITLE_SHRINK}>
            {screen.title}
          </StageText>
          <StageText role="lead" color={stageColors.textMuted}>
            {screen.detail}
          </StageText>
          <People look="pills" entries={screen.people} seats={seats} />
        </View>
      </View>
      {screen.footer !== undefined && <FooterRow footer={screen.footer} seats={seats} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 32 },
  top: { flex: 1, flexDirection: "row", gap: 48 },
  card: { width: CARD_WIDTH },
  copy: { flex: 1, justifyContent: "center", gap: 24 },
});
