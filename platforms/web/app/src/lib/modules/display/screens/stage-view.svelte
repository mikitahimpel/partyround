<script lang="ts">
  import type { ConnectionState } from "@partyround/client-session";
  import {
    finishedSceneOf,
    waitingLookOf,
    type RoomCard,
    type RoomStage,
    type StatusLooks,
  } from "@partyround/client-display";
  import GameStageView from "../screen/game-stage-view.svelte";
  import CountdownStage from "./countdown-stage.svelte";
  import LobbyStage from "./lobby-stage.svelte";
  import PodiumStage from "./podium-stage.svelte";
  import StatusStage from "./status-stage.svelte";
  import { getLocale } from "$lib/paraglide/runtime";

  type Props = {
    room: RoomCard;
    connection: ConnectionState;
    stage: RoomStage;
    now: number;
    looks: StatusLooks;
  };
  let { room, connection, stage, now, looks }: Props = $props();
</script>

{#if stage._tag === "Waiting"}
  <StatusStage look={waitingLookOf(looks, connection)} />
{:else if stage._tag === "SwitchingGame"}
  <StatusStage look={looks.switchingGame} />
{:else if stage._tag === "Lobby"}
  <LobbyStage {room} seats={stage.seats} />
{:else if stage._tag === "Starting"}
  <CountdownStage
    gameTitle={room.gameTitle[getLocale()]}
    mode={room.mode}
    startsAt={stage.startsAt} {now} />
{:else if stage._tag === "Playing"}
  <GameStageView
    stage={stage.game}
    seats={stage.seats}
    {now}
    timerEndsAt={stage.timerEndsAt}
  />
{:else}
  {const scene = $derived(finishedSceneOf(stage))}
  {#if scene._tag === "Podium"}
    <PodiumStage rows={scene.rows} />
  {:else}
    <GameStageView stage={scene.game} seats={stage.seats} {now} timerEndsAt={null} />
  {/if}
{/if}
