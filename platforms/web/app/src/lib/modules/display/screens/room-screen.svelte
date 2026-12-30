<script lang="ts">
  import type { ConnectionState } from "@partyround/client-session";
  import {
    gameEyebrowOf,
    roomHeaderOf,
    screenLocaleOf,
    stageKeyOf,
    type RoomCard,
    type RoomStage,
    type HostRemote,
    type StatusLooks,
  } from "@partyround/client-display";
  import { stageIn, stageOut } from "../kit/motion";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import RoomHeader from "./room-header.svelte";
  import HostBar from "./host-bar.svelte";
  import StageView from "./stage-view.svelte";
  import { getLocale } from "$lib/paraglide/runtime";

  type Props = {
    room: RoomCard;
    connection: ConnectionState;
    stage: RoomStage;
    now: number;
    looks: StatusLooks;
    /** The host's controls, on a display linked to the room's host. */
    remote: HostRemote | null;
  };
  let { room, connection, stage, now, looks, remote }: Props = $props();

  // A game on screen speaks the language of its questions, a room before it its own; the
  // page's language is the last resort.
  const locale = $derived(screenLocaleOf(stage, room.language, getLocale()));
  const roomHeader = $derived(roomHeaderOf(room, connection, stage, gameEyebrowOf, locale));
</script>

<ScreenFrame>
  {#snippet header()}
    <RoomHeader header={roomHeader} />
  {/snippet}
  {#snippet footer()}
    {#if remote !== null}
      <HostBar {remote} />
    {/if}
  {/snippet}
  <!-- A new key plays the stage transition; the same key updates the stage in place. Stages
    overlap while one leaves and the next arrives, so the change reads as one move. -->
  {#key stageKeyOf(stage)}
    <div class="stage" in:stageIn out:stageOut>
      <StageView {room} {connection} {stage} {now} {looks} {locale} />
    </div>
  {/key}
</ScreenFrame>

<style>
  .stage {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
  }
</style>
