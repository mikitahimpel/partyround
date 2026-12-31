<script lang="ts">
  import { fromAtom } from "@partyround/atom-svelte";
  import { delayPassedAtom } from "@partyround/client-session";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Skeleton } from "@partyround/ui/skeleton";
  import * as m from "$lib/paraglide/messages";
  import { roomShape, type RoomLayout } from "./room-frame/room-layout";

  type Props = {
    /** `stage`: the lobby's one centred column. `game`: a game phase, its main column and the
        players' rail across the page. The room's status says which before anything connects. */
    layout?: RoomLayout;
  };

  const shape = roomShape();
  let { layout = shape.layout }: Props = $props();

  /** After this long the copy admits the wait and points at the connection. */
  const SLOW_AFTER_MS = 5000;
  // The lobby's seats: four capsules in a row on a desk, two on a phone.
  const SEATS = 8;
  // A game phase's main card holds a few answer rows; the rail lists the players.
  const MAIN_ROWS = 4;
  const RAIL_ROWS = 5;

  const isSlow = fromAtom(delayPassedAtom(SLOW_AFTER_MS));
</script>

<!-- The loaded page's shape with its text greyed out: the same containers, surfaces and
     heights, so the room replaces it in place and nothing moves. -->
<div
  class="room-loading"
  data-layout={layout}
  role="status"
  aria-live="polite"
  aria-busy="true"
  aria-label={isSlow.current ? m.room_loading_still_connecting() : m.room_loading_stage_title()}
>
  {#if layout === "stage"}
    <div class="room-loading__invite" aria-hidden="true">
      <span class="room-loading__line room-loading__line--join">
        <Skeleton width="16rem" height="var(--space-3)" />
      </span>
      <span class="room-loading__code">
        <Skeleton width="min(100%, 20rem)" height="70%" radius="var(--control-radius)" />
      </span>
      <div class="room-loading__actions">
        <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
        <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
      </div>
    </div>

    <div class="room-loading__card" aria-hidden="true">
      <span class="room-loading__line room-loading__line--title">
        <Skeleton width="6rem" height="var(--space-4)" />
      </span>
      <div class="room-loading__seats">
        {#each { length: SEATS } as _, index (index)}
          <span class="room-loading__seat">
            <Skeleton width="var(--space-9)" height="var(--space-9)" radius="var(--pill-radius)" />
            <Skeleton width="45%" height="var(--space-2_5)" />
          </span>
        {/each}
      </div>
      <span class="room-loading__line room-loading__line--open"></span>
    </div>

    <!-- The game setup row, then the "How to play" row under it. -->
    {#each ["setup", "guide"] as row (row)}
      <div class="room-loading__setup" aria-hidden="true">
        <Skeleton
          width="var(--space-11)"
          height="var(--space-11)"
          radius="calc(var(--card-radius) - var(--setup-inset))"
        />
        <span class="room-loading__setup-text">
          <Skeleton width="9rem" height="var(--space-3_5)" />
          <Skeleton width="6rem" height="var(--space-3)" />
        </span>
      </div>
    {/each}

    <ActionBar class="room-loading__bar">
      {#snippet secondary()}
        <span class="room-loading__status" aria-hidden="true">
          <span class="room-loading__line room-loading__line--status-title">
            <Skeleton width="10rem" height="var(--space-3_5)" />
          </span>
          <span class="room-loading__line room-loading__line--status-note">
            <Skeleton width="14rem" height="var(--space-3)" />
          </span>
        </span>
      {/snippet}
      <span class="room-loading__button" aria-hidden="true">
        <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
      </span>
    </ActionBar>
  {:else}
    {#if shape.night}
      <!-- The night's card: its title, the game under way, and the host's buttons. -->
      <div class="room-loading__card room-loading__night" aria-hidden="true">
        <span class="room-loading__line room-loading__line--title">
          <Skeleton width="7rem" height="var(--space-4)" />
        </span>
        <span class="room-loading__night-game">
          <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--mark-radius)" />
          <span class="room-loading__setup-text">
            <Skeleton width="min(100%, 12rem)" height="var(--space-3)" />
            <Skeleton width="min(100%, 16rem)" height="var(--space-4)" />
          </span>
        </span>
        {#if shape.host}
          <span class="room-loading__night-actions">
            <Skeleton width="8rem" height="var(--control-height-md)" radius="var(--control-radius)" />
            <Skeleton width="6rem" height="var(--control-height-md)" radius="var(--control-radius)" />
          </span>
        {/if}
      </div>
    {/if}
    <div class="room-loading__main" aria-hidden="true">
      <div class="room-loading__card">
        <span class="room-loading__line room-loading__line--title">
          <Skeleton width="12rem" height="var(--space-4)" />
        </span>
        <Skeleton width="80%" height="var(--space-6)" />
        {#each { length: MAIN_ROWS } as _, index (index)}
          <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
        {/each}
      </div>
    </div>
    <div class="room-loading__rail" aria-hidden="true">
      <div class="room-loading__card">
        <span class="room-loading__line room-loading__line--title">
          <Skeleton width="6rem" height="var(--space-4)" />
        </span>
        {#each { length: RAIL_ROWS } as _, index (index)}
          <span class="room-loading__rail-row">
            <Skeleton width="var(--space-8)" height="var(--space-8)" radius="var(--pill-radius)" />
            <Skeleton width="50%" height="var(--space-3)" />
          </span>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  /* The lobby's column: the same width, rows and gaps as LobbyPhase. */
  .room-loading[data-layout="stage"] {
    display: grid;
    flex: 1;
    grid-template-rows: auto auto auto auto 1fr;
    gap: var(--space-3_5);
    width: min(100%, var(--page-width-stage));
    margin-inline: auto;
  }

  .room-loading > :global(.room-loading__bar) {
    margin-top: auto;
  }

  /* The invite's cream face, at the code's own height. */
  .room-loading__invite {
    --loading-code-height: var(--text-5xl);
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    padding: var(--space-8) var(--space-5) var(--space-6);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation-hero);
  }

  .room-loading__code {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: var(--loading-code-height);
  }

  .room-loading__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
    width: 100%;
  }

  .room-loading__card {
    display: grid;
    gap: var(--space-4);
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  .room-loading__seats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
  }

  /* A phone draws the players only, two rows of two. */
  .room-loading__seat:nth-child(n + 5) {
    display: none;
  }

  .room-loading__seat {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    height: var(--space-12);
    padding: 0 var(--space-4) 0 var(--space-1_5);
    background: var(--color-fill);
    border-radius: var(--pill-radius);
  }

  .room-loading__setup {
    /* The mark's corner follows the card's, less the space between them. */
    --setup-inset: var(--space-3);
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--row-height);
    padding: var(--setup-inset) var(--space-4) var(--setup-inset) var(--setup-inset);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* The lines shrink with a narrow card instead of pushing it past the window. */
  .room-loading__setup-text {
    display: grid;
    flex: 1;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .room-loading__status {
    display: grid;
    gap: var(--space-0_5);
  }

  .room-loading__line--status-title {
    height: var(--text-body--line-height);
  }

  .room-loading__line--status-note {
    height: var(--text-callout--line-height);
  }

  .room-loading__line--open {
    height: var(--text-callout--line-height);
  }

  .room-loading__button {
    width: 8rem;
  }

  /* Each text placeholder keeps the line box of the text it stands for. */
  .room-loading__line {
    display: flex;
    align-items: center;
    max-width: 100%;
  }

  .room-loading__line--join {
    height: var(--text-callout--line-height);
  }

  .room-loading__line--title {
    height: var(--text-body--line-height);
  }

  /* A game phase: the main column and the rail, as StageLayout lays them out. */
  .room-loading[data-layout="game"] {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }

  .room-loading__main,
  .room-loading__rail {
    display: grid;
    align-content: start;
    gap: var(--page-gap);
    min-width: 0;
  }

  .room-loading__night {
    grid-column: 1 / -1;
  }

  .room-loading__night-game,
  .room-loading__night-actions {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .room-loading__night-actions {
    gap: var(--space-2);
  }

  .room-loading__rail-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-10);
  }

  @media (max-width: 767px) {
    .room-loading__line--status-note {
      display: none;
    }

    :global(.room-loading__bar) {
      padding: var(--space-3);
    }

    :global(.room-loading__bar .action-bar__secondary) {
      flex-basis: 100%;
      justify-content: center;
    }

    .room-loading__status {
      justify-items: center;
    }

    :global(.room-loading__bar .action-bar__primary) {
      flex: 1 1 100%;
      margin-left: 0;
    }

    .room-loading__button {
      width: 100%;
    }
  }

  @media (min-width: 768px) {
    .room-loading[data-layout="stage"] {
      gap: var(--space-5);
    }

    .room-loading__invite {
      --loading-code-height: calc(var(--text-display) * 2.4);
      gap: var(--space-5);
      padding: var(--space-10) var(--space-10) var(--space-9);
      border-radius: var(--card-radius-hero);
    }

    .room-loading__actions {
      grid-template-columns: repeat(2, 9rem);
      justify-content: center;
      width: auto;
    }

    .room-loading__line--title {
      height: var(--text-title-3--line-height);
    }

    .room-loading__seats {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-3);
    }

    .room-loading__seat:nth-child(n + 5) {
      display: flex;
    }

    .room-loading__line--open {
      display: none;
    }

    .room-loading__setup {
      --setup-inset: var(--space-5);
      gap: var(--space-4);
      padding-right: var(--space-6);
    }
  }

  @media (max-width: 1023px) {
    .room-loading__rail {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .room-loading[data-layout="game"] {
      grid-template-columns: minmax(0, 1fr) var(--rail-width);
      align-items: start;
    }
  }
</style>
