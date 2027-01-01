<script lang="ts">
  import { Option } from "effect";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { anyRoomSession, type RoomKey } from "@partyround/client-session";
  import type { GameModeId } from "@partyround/schema";
  import { Switch } from "@partyround/ui/switch";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    mode: GameModeId;
    roomKey: RoomKey;
  };

  let { mode, roomKey }: Props = $props();

  // The parent keys this on the room and its game, so the session is fixed for its life.
  // svelte-ignore state_referenced_locally
  const session = anyRoomSession(mode);
  // svelte-ignore state_referenced_locally
  const lobby = fromAtom(session.lobby(roomKey));
  // svelte-ignore state_referenced_locally
  const tell = useAtomAction(session.sendRoomAction(roomKey));

  const open = $derived(Option.getOrNull(lobby.current)?.topicsOpen === true);
</script>

<!-- The host's room setting: players suggest topics for the next quiz from their lobby. The room
     answers with its next message, which turns the switch. -->
<Switch
  checked={open}
  label={m.room_topics_switch()}
  disabled={Option.isNone(lobby.current)}
  onCheckedChange={(checked) => void tell.trigger({ _tag: "OpenTopics", open: checked })}
/>
