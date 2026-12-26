<script lang="ts">
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom } from "@partyround/atom-svelte";
  import { displayKeyOf, roomAtom, type DisplayCredentials } from "@partyround/client-session";
  import * as m from "$lib/paraglide/messages";
  import DisplayNotice from "./display-notice.svelte";
  import RoomDisplay from "./room-display.svelte";

  type Props = { roomCode: string; display: DisplayCredentials; origin: string };
  let { roomCode, display, origin }: Props = $props();

  const roomResult = $derived(fromAtom(roomAtom(roomCode)));
  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const displayKey = $derived(displayKeyOf(display, roomCode));
</script>

{#if room}
  {#key displayKey}
    <RoomDisplay {room} {displayKey} {origin} />
  {/key}
{:else if AsyncResult.isFailure(roomResult.current)}
  <DisplayNotice title={m.display_notice_room_missing()} />
{:else}
  <DisplayNotice title={m.display_notice_loading_room()} busy />
{/if}
