<script lang="ts">
  import { Option } from "effect";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { anyRoomSession, type RoomKey } from "@partyround/client-session";
  import type { GameModeId } from "@partyround/schema";
  import RoomTopicsCard from "./room-topics-card.svelte";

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

  const room = $derived(Option.getOrNull(lobby.current));
</script>

<!-- Shown only while the host lets players suggest topics. -->
{#if room?.topicsOpen}
  <RoomTopicsCard
    topics={room.topics ?? []}
    viewerId={roomKey.playerId}
    onSuggest={(text) => void tell.trigger({ _tag: "SuggestTopic", text })}
    onLike={(topicId) => void tell.trigger({ _tag: "LikeTopic", topicId })}
  />
{/if}
