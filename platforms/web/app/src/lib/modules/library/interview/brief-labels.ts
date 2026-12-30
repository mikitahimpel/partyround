import type { BriefTopic, BriefValue } from "@partyround/protocol-library";
import type { BriefRow } from "@partyround/client-session";
import type { GameModeId } from "@partyround/schema";
import * as m from "$lib/paraglide/messages";
import { boardSizeLabel, gameSizeLabel, packLanguageLabel } from "../pack-size";

const TOPIC_LABELS = {
  players: m.library_brief_topic_players,
  theme: m.library_brief_topic_theme,
  language: m.library_brief_topic_language,
  difficulty: m.library_brief_topic_difficulty,
  length: m.library_brief_topic_length,
} as const satisfies Record<BriefTopic, () => string>;

export const topicLabel = (topic: BriefTopic) => TOPIC_LABELS[topic]();

/** A settled answer in the page's language: the host's words, a language, or a size. */
export const valueLabel = (value: BriefValue, gameId: GameModeId): string => {
  switch (value._tag) {
    case "Words":
      return value.text;
    case "Language":
      return packLanguageLabel(value.language);
    case "Size":
      return gameSizeLabel(gameId, value.count);
    case "BoardSize":
      return boardSizeLabel(value);
  }
};

/** What a row of "Your pack so far" says about its topic. */
export const rowValue = (row: BriefRow, gameId: GameModeId): string => {
  switch (row._tag) {
    case "Decided":
      return valueLabel(row.value, gameId);
    case "Assumed":
      return m.library_brief_assumed({ value: valueLabel(row.value, gameId) });
    case "Asking":
      return m.library_brief_asking();
    case "Open":
      return m.library_brief_open();
  }
};
