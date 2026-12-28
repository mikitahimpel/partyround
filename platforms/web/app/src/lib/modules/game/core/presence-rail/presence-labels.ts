import * as m from "$lib/paraglide/messages";

export type PresenceMode = "ready" | "submitted-roles" | "answered" | "revealed" | "standings";

export type PresenceLayout = "rail" | "strip";

export type PresenceItem = {
  id: string;
  displayName: string;
  isCurrent: boolean;
  isAdmin?: boolean;
  /** Mode-specific state: ready/submitted/answered = boolean; standings = numeric score. */
  state: boolean | number;
};

type Copy = Record<PresenceMode, () => string>;

const EYEBROW: Copy = {
  ready: () => m.game_presence_ready_eyebrow(),
  "submitted-roles": () => m.game_presence_submitted_roles_eyebrow(),
  answered: () => m.game_presence_answered_eyebrow(),
  revealed: () => m.game_presence_revealed_eyebrow(),
  standings: () => m.game_presence_standings_eyebrow(),
};

const LABEL: Copy = {
  ready: () => m.game_presence_ready_label(),
  "submitted-roles": () => m.game_presence_submitted_label(),
  answered: () => m.game_presence_answered_label(),
  revealed: () => m.game_presence_revealed_label(),
  standings: () => m.game_presence_players_label(),
};

const ACTIVE_STATUS: Copy = {
  ready: () => m.game_player_list_status_ready(),
  "submitted-roles": () => m.game_presence_status_submitted(),
  answered: () => m.game_presence_status_answered(),
  revealed: () => m.game_presence_status_revealed(),
  standings: () => m.game_presence_status_score(),
};

const PENDING_STATUS: Copy = {
  ready: () => m.game_player_list_status_waiting(),
  answered: () => m.game_player_list_status_waiting(),
  "submitted-roles": () => m.game_presence_status_pending(),
  revealed: () => m.game_presence_status_hidden(),
  standings: () => m.game_presence_status_score(),
};

export const defaultEyebrow = (mode: PresenceMode) => EYEBROW[mode]();

export const defaultLabel = (mode: PresenceMode) => LABEL[mode]();

export const statusLabel = (mode: PresenceMode, isActive: boolean) =>
  isActive ? ACTIVE_STATUS[mode]() : PENDING_STATUS[mode]();
