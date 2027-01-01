<script lang="ts">
  import type { Snippet } from "svelte";
  import type { GameSetup, LobbyView } from "@partyround/client-session";
  import { GameGuideRow } from "$lib/modules/game/guide";
  import GameSetupRow from "./lobby/game-setup-row.svelte";
  import LobbyActionBar from "./lobby/lobby-action-bar.svelte";
  import LobbyHero from "./lobby/lobby-hero.svelte";

  type Props = {
    view: LobbyView;
    roomCode: string;
    /** Where players type the code, such as "partyround.day". */
    site: string;
    /** `null` until the room's record arrives; the row then holds its place empty. */
    setup: GameSetup | null;
    busy: boolean;
    /** Copy invite link and, for the host, Show on TV. */
    inviteActions: Snippet;
    /** The host's "Change game setup". */
    setupAction?: Snippet;
    /**
     * The room has no game on its table (none chosen yet, or the last one ended): the lobby
     * shows `betweenGames` (the next game) instead of readying up for one.
     */
    isBetweenGames?: boolean;
    betweenGames?: Snippet;
    /** What the room adds under the game ahead: the players' topics. */
    extra?: Snippet;
    onReady: () => void;
    onStart: () => void;
  };

  let {
    view,
    roomCode,
    site,
    setup,
    busy,
    inviteActions,
    setupAction,
    isBetweenGames = false,
    betweenGames,
    extra,
    onReady,
    onStart,
  }: Props = $props();
</script>

<!-- One stage: the code on its cream face, the table on a card, the game ahead in one row with
     how it is played under it, and what to do next in the bar along the bottom. -->
<div class="lobby">
  <LobbyHero {roomCode} {site} {view} actions={inviteActions} />
  {#if isBetweenGames && betweenGames}
    {@render betweenGames()}
  {:else if setup}
    <GameSetupRow {setup} isHost={view.isHost} action={setupAction} />
    <GameGuideRow gameId={setup.gameId} />
  {:else}
    <div class="lobby__setup-slot" aria-hidden="true"></div>
    <div class="lobby__setup-slot" aria-hidden="true"></div>
  {/if}
  {@render extra?.()}
  {#if !isBetweenGames}<LobbyActionBar {view} {busy} {onReady} {onStart} />{/if}
</div>

<style>
  /* The invite, the table, the setup row, "How to play" and the players' topics stack; the bar
     comes last and rests on the window's bottom edge (see RoomFrame). */
  .lobby {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-3_5);
  }

  /* The bar spans the column and sinks to the bottom of the page when the stage is short. */
  .lobby > :global(.lobby-bar) {
    margin-top: auto;
  }

  .lobby__setup-slot {
    min-height: calc(var(--space-11) + 2 * var(--space-3));
  }

  @media (min-width: 768px) {
    .lobby {
      gap: var(--space-5);
    }
  }
</style>
