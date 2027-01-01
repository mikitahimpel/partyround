import { HeadingAside, type Heading, type PropSize } from "@partyround/game-sdk/screen";
import { fitTitle, stageColors, stageType } from "@partyround/display-model";
import { useState } from "react";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";

import { StagePicture } from "../pictures/stage-picture.tsx";
import { Prop } from "../props/prop.tsx";
import { StageText } from "../stage/stage-text.tsx";
import { TimerPuck } from "../stage/timer-puck.tsx";

const PROP_BOXES: Readonly<Record<PropSize, { width: number; height: number }>> = {
  hero: { width: 400, height: 380 },
  // The deck stays inside the safe area and clear of the header band above it.
  large: { width: 340, height: 340 },
  // Picture answers need the height: the heading gives up a third of its own.
  compact: { width: 260, height: 260 },
  small: { width: 240, height: 240 },
};
const PICTURES = { large: { width: 400, height: 300 }, medium: { width: 320, height: 240 } };
const PUCKS = { large: 260, medium: 200 };
// A picture beside a prop shares its rounder corner; beside plain copy it is a touch tighter.
const PROP_PICTURE_RADIUS = 32;
const PLAIN_PICTURE_RADIUS = 28;
const COUNTER_SIZE = 96;
const COUNTER_TOTAL_SIZE = 36;
const COUNTER_INK = "#1d3a3c";

type CounterProps = { readonly current: number; readonly total: number };

function Counter({ current, total }: CounterProps) {
  return (
    <View style={styles.counter}>
      <StageText role="hero" color={COUNTER_INK} style={styles.counterMain}>
        {current}
      </StageText>
      <StageText role="label" color={COUNTER_INK} style={styles.counterTotal}>
        /{total}
      </StageText>
    </View>
  );
}

function Aside({ aside, now, beside }: { aside: HeadingAside; now: number; beside: boolean }) {
  return HeadingAside.$match(aside, {
    Timer: ({ endsAt, size }) => <TimerPuck endsAt={endsAt} now={now} size={PUCKS[size]} />,
    Picture: ({ image, size }) => (
      <StagePicture
        image={image}
        style={[
          { borderRadius: beside ? PROP_PICTURE_RADIUS : PLAIN_PICTURE_RADIUS },
          PICTURES[size],
        ]}
      />
    ),
  });
}

/**
 * The top of a play screen. Its spacing follows what it holds: a hero prop gets the most air,
 * a card with a counter sits close to its question, plain copy sits between them.
 */
export function HeadingRow({ heading, now }: { readonly heading: Heading; readonly now: number }) {
  const prop = heading.prop;
  const hero = prop?.size === "hero";
  // A title given lines fits them (fitTitle, shared with the web's /display): the largest size
  // whose lines hold it with its longest word whole, down to 48 pt, then a line or two more
  // rather than an ellipsis. Measured once laid out; the design size until then.
  const [titleWidth, setTitleWidth] = useState(0);
  const onTitleLayout = (event: LayoutChangeEvent) =>
    setTitleWidth(Math.round(event.nativeEvent.layout.width));
  const design = stageType[heading.scale].fontSize;
  const fit =
    heading.lines === undefined
      ? { fontSize: design, lines: undefined }
      : fitTitle({ text: heading.title, width: titleWidth, lines: heading.lines, size: design });
  const title = (
    <View style={heading.detail === undefined && styles.grow} onLayout={onTitleLayout}>
      <StageText
        role={heading.scale}
        numberOfLines={fit.lines}
        style={{ fontSize: fit.fontSize, lineHeight: Math.round(fit.fontSize * 1.06) }}
      >
        {heading.title}
      </StageText>
    </View>
  );
  return (
    <View style={[styles.row, hero ? styles.heroRow : prop ? styles.propRow : styles.plainRow]}>
      {prop !== undefined && (
        <Prop name={prop.name} box={PROP_BOXES[prop.size]}>
          {prop.counter === undefined ? undefined : <Counter {...prop.counter} />}
        </Prop>
      )}
      {heading.detail === undefined ? (
        title
      ) : (
        <View style={[styles.copy, hero && styles.heroCopy]}>
          {title}
          <StageText role="lead" color={stageColors.textMuted}>
            {heading.detail}
          </StageText>
        </View>
      )}
      {heading.aside.map((aside) => (
        <Aside key={aside._tag} aside={aside} now={now} beside={prop !== undefined} />
      ))}
    </View>
  );
}

/** How far apart a play screen's parts stand, from its heading as above. */
export const playGap = (heading: Heading): number => {
  if (heading.prop?.size === "hero") return 32;
  if (heading.prop !== undefined) return 18;
  return 24;
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  heroRow: { gap: 48 },
  propRow: { gap: 24 },
  plainRow: { gap: 40 },
  grow: { flex: 1 },
  copy: { flex: 1, gap: 12 },
  heroCopy: { justifyContent: "center", gap: 24 },
  counter: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  counterMain: { fontSize: COUNTER_SIZE, lineHeight: COUNTER_SIZE, fontWeight: "900" },
  counterTotal: { fontSize: COUNTER_TOTAL_SIZE, lineHeight: COUNTER_TOTAL_SIZE },
});
