import { Match } from "effect";
import type { LobbyStatus } from "@partyround/client-session";
import * as m from "$lib/paraglide/messages";

export interface StatusLine {
  readonly title: string;
  readonly note: string;
}

const waitingNote = (isHost: boolean) =>
  isHost ? m.lobby_note_host_waiting() : m.lobby_note_guest_waiting();

/** The words of the lobby's status line; which case applies is the view model's decision. */
export const statusLine = (status: LobbyStatus, isHost: boolean): StatusLine =>
  Match.valueTags(status, {
    NeedPlayers: ({ missing }) => ({
      title: m.lobby_status_need_players({ count: missing }),
      note: m.lobby_status_need_players_note(),
    }),
    YouNotReady: () => ({ title: m.lobby_status_you_not_ready(), note: waitingNote(isHost) }),
    WaitingForOne: ({ name }) => ({
      title: m.lobby_status_waiting_one({ name }),
      note: waitingNote(isHost),
    }),
    WaitingForTwo: ({ first, second }) => ({
      title: m.lobby_status_waiting_two({ first, second }),
      note: waitingNote(isHost),
    }),
    WaitingForMany: ({ count }) => ({
      title: m.lobby_status_waiting_many({ count }),
      note: waitingNote(isHost),
    }),
    AllReady: () => ({
      title: m.lobby_status_all_ready(),
      note: isHost ? m.lobby_note_host_ready() : m.lobby_note_guest_ready(),
    }),
    Starting: () => ({
      title: m.game_lobby_starting_button(),
      note: m.game_lobby_action_note_starting(),
    }),
  });
