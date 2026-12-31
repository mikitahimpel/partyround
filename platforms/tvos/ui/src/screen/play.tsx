import { Block, StageScreen } from "@partyround/game-sdk/screen";
import {
  boardRows,
  rankedRows,
  resultNoteColor,
  stageColors,
  standingsBoard,
  type Seats,
} from "@partyround/display-model";
import { StyleSheet, View } from "react-native";

import { Prop } from "../props/prop.tsx";
import { StageText } from "../stage/stage-text.tsx";
import { StandingPill } from "../stage/standing-pill.tsx";
import { ChoiceCards, ChoicePills, Placard } from "./choices.tsx";
import { Deal } from "./deal.tsx";
import { FooterRow } from "./footer.tsx";
import { Grid } from "./grid.tsx";
import { HeadingRow, playGap } from "./heading.tsx";
import { People } from "./people.tsx";
import { materialShadow } from "../stage/material.tsx";

type Play = Extract<StageScreen, { readonly _tag: "Play" }>;
type Results = Extract<StageScreen, { readonly _tag: "Results" }>;
type ScreenProps<Screen> = {
  readonly screen: Screen;
  readonly seats: Seats;
  readonly now: number;
};

const RESULTS_PROP_BOX = { width: 240, height: 240 };
// A round's questions are read from the sofa: the lead size, two lines when a question is long.
const RESULT_LINES = 2;
const STANDING_ROWS = 5;
const STANDING_HEIGHT = 84;

function BlockView({ block, seats }: { readonly block: Block; readonly seats: Seats }) {
  return Block.$match(block, {
    Choices: ({ look, items }) =>
      look === "cards" ? <ChoiceCards items={items} /> : <ChoicePills items={items} />,
    Placard: ({ text }) => <Placard text={text} />,
    Deal: ({ cards }) => <Deal cards={cards} />,
    People: ({ look, entries }) => <People look={look} entries={entries} seats={seats} />,
    Grid: ({ columns, standings }) => (
      <Grid columns={columns} standings={standings} seats={seats} />
    ),
  });
}

/** A heading, the blocks under it top to bottom, and the footer along the bottom. */
export function PlayScreen({ screen, seats, now }: ScreenProps<Play>) {
  return (
    <View style={[styles.stage, { gap: playGap(screen.heading) }]}>
      <HeadingRow heading={screen.heading} now={now} />
      {screen.body.map((block, index) => (
        <BlockView key={`${block._tag}-${index}`} block={block} seats={seats} />
      ))}
      {screen.footer !== undefined && <FooterRow footer={screen.footer} seats={seats} />}
    </View>
  );
}

/** Numbered results beside the standings, under a prop, a title and an unnumbered lead. */
export function ResultsScreen({ screen, seats }: ScreenProps<Results>) {
  const board = standingsBoard(screen.standings, seats);
  const standings = rankedRows(boardRows(board)).slice(0, STANDING_ROWS);
  return (
    <View style={styles.results}>
      <View style={styles.summary}>
        <View style={styles.summaryHead}>
          <Prop name={screen.prop} box={RESULTS_PROP_BOX} />
          <StageText role="headline" style={styles.grow}>
            {screen.title}
          </StageText>
        </View>
        <View style={styles.rows}>
          {screen.lead !== undefined && (
            <View style={styles.lead}>
              <StageText role="lead" numberOfLines={RESULT_LINES} style={styles.grow}>
                {screen.lead.text}
              </StageText>
              <StageText role="chip" color={stageColors.live}>
                {screen.lead.note}
              </StageText>
            </View>
          )}
          {screen.rows.map((row) => (
            <View key={row.number} style={styles.row}>
              <StageText role="label" color={stageColors.gold} style={styles.number}>
                {row.number}
              </StageText>
              <StageText role="lead" numberOfLines={RESULT_LINES} style={styles.grow}>
                {row.text}
              </StageText>
              <StageText role="chip" color={resultNoteColor(row.tone)}>
                {row.note}
              </StageText>
            </View>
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

const styles = StyleSheet.create({
  stage: { flex: 1 },
  grow: { flex: 1 },
  results: { flex: 1, flexDirection: "row", alignItems: "center", gap: 64 },
  summary: { flex: 1, gap: 40 },
  summaryHead: { flexDirection: "row", alignItems: "center", gap: 32 },
  rows: { gap: 16 },
  lead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    paddingHorizontal: 32,
    paddingBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    paddingHorizontal: 32,
    paddingVertical: 24,
    borderRadius: 28,
    backgroundColor: stageColors.card,
    boxShadow: materialShadow("surface"),
  },
  number: { width: 40, fontWeight: "900" },
  standings: { width: 520, gap: 16 },
});
