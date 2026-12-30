<script lang="ts">
  import { fromAtom } from "@partyround/atom-svelte";
  import { delayPassedAtom } from "@partyround/client-session";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Skeleton } from "@partyround/ui/skeleton";
  import * as m from "$lib/paraglide/messages";

  /** After this long the copy admits the wait and points at the connection. */
  const SLOW_AFTER_MS = 5000;
  // The lobby draws eight seats in a row on a desk and four on a phone.
  const SEATS = 8;

  const isSlow = fromAtom(delayPassedAtom(SLOW_AFTER_MS));
</script>

<!-- The lobby's shape while the room connects: the same card, row and bar at the same heights,
     so nothing moves when the room arrives. -->
<div class="room-loading" role="status" aria-live="polite" aria-busy="true">
  <div class="room-loading__hero" aria-hidden="true">
    <span class="room-loading__line room-loading__line--join">
      <Skeleton width="16rem" height="var(--space-3)" />
    </span>
    <Skeleton width="20rem" height="var(--loading-code-height)" radius="var(--control-radius)" />
    <div class="room-loading__actions">
      <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
      <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
    </div>
    <div class="room-loading__players">
      <span class="room-loading__line room-loading__line--title">
        <Skeleton width="6rem" height="var(--space-4)" />
      </span>
      <div class="room-loading__seats">
        {#each { length: SEATS } as _, index (index)}
          <div class="room-loading__seat">
            <Skeleton
              width="var(--seat-size)"
              height="var(--seat-size)"
              radius="var(--pill-radius)"
            />
            <span class="room-loading__line room-loading__line--name">
              <Skeleton width="3rem" height="var(--space-2_5)" />
            </span>
            <span class="room-loading__line room-loading__line--note"></span>
          </div>
        {/each}
      </div>
      <span class="room-loading__line room-loading__line--open"></span>
    </div>
  </div>

  <!-- The game setup row, then the "How to play" row under it. -->
  {#each ["setup", "guide"] as row (row)}
    <div class="room-loading__setup" aria-hidden="true">
      <Skeleton width="var(--space-11)" height="var(--space-11)" radius="var(--control-radius)" />
      <div class="room-loading__setup-text">
        <span class="room-loading__line room-loading__line--setup-title">
          <Skeleton width="9rem" height="var(--space-3_5)" />
        </span>
        <span class="room-loading__line room-loading__line--setup-summary">
          <Skeleton width="14rem" height="var(--space-3)" />
        </span>
      </div>
    </div>
  {/each}

  <ActionBar class="room-loading__bar">
    {#snippet secondary()}
      <p class="room-loading__message">
        <span class="room-loading__title">
          {isSlow.current ? m.room_loading_still_connecting() : m.room_loading_stage_title()}
        </span>
        <span class="room-loading__copy">
          {isSlow.current ? m.room_loading_slow_copy() : m.room_loading_stage_copy()}
        </span>
      </p>
    {/snippet}
    <span class="room-loading__button">
      <Skeleton height="var(--control-height-lg)" radius="var(--control-radius)" />
    </span>
  </ActionBar>
</div>

<style>
  .room-loading {
    --seat-size: var(--space-14);
    --loading-code-height: var(--space-12);
    display: grid;
    flex: 1;
    grid-template-rows: auto auto auto 1fr;
    gap: var(--space-3_5);
    width: min(100%, var(--page-width-stage));
    margin-inline: auto;
  }

  .room-loading__hero {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    padding: var(--space-5) var(--space-4);
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  /* The bar takes the last row, so it rests on the window's bottom edge (see RoomFrame). */
  .room-loading > :global(.room-loading__bar) {
    align-self: end;
  }

  .room-loading__hero > :global([data-slot="skeleton"]) {
    max-width: 100%;
  }

  .room-loading__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
    width: 100%;
  }

  .room-loading__players {
    display: grid;
    gap: var(--space-4);
    width: 100%;
    padding-top: var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .room-loading__seats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-3) var(--space-2);
  }

  .room-loading__seat {
    display: grid;
    justify-items: center;
    gap: var(--space-1_5);
  }

  /* A phone shows one row of four seats. */
  .room-loading__seat:nth-child(n + 5) {
    display: none;
  }

  .room-loading__setup {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--row-height);
    padding: var(--space-3) var(--space-3_5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .room-loading__setup-text {
    display: grid;
    gap: var(--space-0_5);
  }

  /* Each text placeholder takes the line box of the text it stands for, so the card is as tall
     as the loaded one. The heights follow the lobby's type, phone first. */
  .room-loading__line {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 100%;
  }

  .room-loading__line--join {
    height: var(--text-callout--line-height);
  }

  .room-loading__line--title {
    height: var(--text-body--line-height);
    justify-content: start;
  }

  .room-loading__line--name {
    height: var(--text-caption--line-height);
  }

  .room-loading__line--note {
    height: var(--text-micro--line-height);
    margin-top: calc(-1 * var(--space-1));
  }

  /* "4 more can join with the code", under the phone's one row of seats. */
  .room-loading__line--open {
    height: var(--text-callout--line-height);
  }

  .room-loading__line--setup-title {
    height: var(--text-body--line-height);
    justify-content: start;
  }

  .room-loading__line--setup-summary {
    height: var(--text-callout--line-height);
    justify-content: start;
  }

  .room-loading__message {
    display: grid;
    gap: var(--space-0_5);
    margin: 0;
  }

  /* On a phone the bar is the title over a full-width button, as in the lobby. */
  @media (max-width: 767px) {
    :global(.room-loading__bar) {
      flex-wrap: wrap;
    }

    :global(.room-loading__bar .action-bar__secondary) {
      flex-basis: 100%;
      justify-content: center;
    }

    :global(.room-loading__bar .action-bar__primary) {
      flex: 1 1 100%;
      margin-left: 0;
    }

    .room-loading__button {
      width: 100%;
    }

    .room-loading__message {
      text-align: center;
    }

    .room-loading__copy {
      display: none;
    }
  }

  .room-loading__button {
    width: 8rem;
  }

  .room-loading__title {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .room-loading__copy {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  @media (min-width: 768px) {
    .room-loading {
      --seat-size: var(--space-16);
      --loading-code-height: calc(var(--text-display) * 2.4);
      gap: var(--space-5);
    }

    .room-loading__hero {
      gap: var(--space-5);
      padding: var(--space-9) var(--space-10) var(--space-8);
      border-radius: var(--card-radius-hero);
    }

    /* Two buttons' width, centred, as the code card's buttons stand. */
    .room-loading__actions {
      grid-template-columns: repeat(2, 10rem);
      justify-content: center;
    }

    .room-loading__players {
      margin-top: var(--space-1_5);
    }

    .room-loading__line--title {
      height: var(--text-title-3--line-height);
    }

    .room-loading__line--open {
      display: none;
    }

    .room-loading__seats {
      grid-template-columns: repeat(8, minmax(0, 1fr));
      gap: var(--space-4) var(--space-3);
    }

    .room-loading__seat:nth-child(n + 5) {
      display: grid;
    }

    .room-loading__setup {
      gap: var(--space-4);
      padding: var(--space-4) var(--space-5);
    }
  }
</style>
