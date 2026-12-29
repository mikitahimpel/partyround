import type { BriefTopic } from "@partyround/protocol-library";
import type { BriefRow } from "@partyround/client-session";
import * as m from "$lib/paraglide/messages";

const TOPIC_LABELS = {
  players: m.library_brief_topic_players,
  theme: m.library_brief_topic_theme,
  language: m.library_brief_topic_language,
  difficulty: m.library_brief_topic_difficulty,
  length: m.library_brief_topic_length,
} as const satisfies Record<BriefTopic, () => string>;

export const topicLabel = (topic: BriefTopic) => TOPIC_LABELS[topic]();

/** What a row of "Your pack so far" says about its topic. */
export const rowValue = (row: BriefRow): string => {
  switch (row._tag) {
    case "Decided":
      return row.value;
    case "Assumed":
      return m.library_brief_assumed({ value: row.value });
    case "Asking":
      return m.library_brief_asking();
    case "Open":
      return m.library_brief_open();
  }
};
