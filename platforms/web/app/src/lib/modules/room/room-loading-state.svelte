<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { Skeleton } from "@partyround/ui/skeleton";
  import * as m from "$lib/paraglide/messages";

  /** After this long the copy admits the wait and points at the connection. */
  const SLOW_AFTER_MS = 5000;
  const SEAT_ROWS = 4;

  let isSlow = $state(false);
  let slowTimer: ReturnType<typeof setTimeout> | null = null;

  onMount(() => {
    slowTimer = setTimeout(() => {
      isSlow = true;
    }, SLOW_AFTER_MS);
  });

  onDestroy(() => {
    if (slowTimer) clearTimeout(slowTimer);
  });
</script>

<section class="room-loading" role="status" aria-live="polite" aria-busy="true">
  <p class="room-loading__message">
    <span class="room-loading__title">
      {isSlow ? m.room_loading_still_connecting() : m.room_loading_stage_title()}
    </span>
    <span class="room-loading__copy">
      {isSlow ? m.room_loading_slow_copy() : m.room_loading_stage_copy()}
    </span>
  </p>

  <div class="room-loading__grid" aria-hidden="true">
    <div class="room-loading__main">
      <div class="room-loading__card room-loading__invite">
        <div class="room-loading__stack">
          <Skeleton width="5rem" height="var(--space-3)" />
          <Skeleton
            width="12rem"
            height="var(--loading-code-height)"
            radius="var(--control-radius)"
          />
          <Skeleton width="16rem" height="var(--space-3)" />
        </div>
        <div class="room-loading__stack">
          <Skeleton height="var(--space-9)" radius="var(--control-radius)" />
          <div class="room-loading__pair">
            <Skeleton height="var(--space-9)" radius="var(--control-radius)" />
            <Skeleton height="var(--space-9)" radius="var(--control-radius)" />
          </div>
        </div>
      </div>

      <div class="room-loading__card room-loading__stack">
        <Skeleton width="10rem" height="var(--space-4)" />
        <Skeleton width="18rem" height="var(--space-3)" />
        <Skeleton height="var(--space-11)" radius="var(--card-nested-radius)" />
      </div>
    </div>

    <div class="room-loading__card room-loading__seats">
      <Skeleton width="6rem" height="var(--space-4)" />
      {#each { length: SEAT_ROWS } as _, index (index)}
        <div class="room-loading__seat">
          <Skeleton width="var(--space-8)" height="var(--space-8)" radius="var(--pill-radius)" />
          <Skeleton width="7rem" height="var(--space-3)" />
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .room-loading {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .room-loading__message {
    display: grid;
    gap: var(--space-0_5);
    margin: 0;
  }

  .room-loading__title {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
  }

  .room-loading__copy {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .room-loading__grid {
    --loading-code-height: var(--space-10);
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .room-loading__main {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .room-loading__card {
    min-width: 0;
    padding: var(--card-padding);
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .room-loading__invite {
    display: grid;
    gap: var(--space-5);
  }

  .room-loading__stack {
    display: grid;
    gap: var(--space-2_5);
    min-width: 0;
  }

  .room-loading__stack > :global([data-slot="skeleton"]) {
    max-width: 100%;
  }

  .room-loading__pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .room-loading__seats {
    display: grid;
    gap: var(--space-3);
    align-content: start;
  }

  .room-loading__seat {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  @media (min-width: 768px) {
    .room-loading__invite {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
      align-items: end;
      gap: var(--space-8);
    }

    .room-loading__card {
      padding: var(--card-padding);
    }
  }

  @media (min-width: 1024px) {
    .room-loading__grid {
      --loading-code-height: var(--space-14);
      grid-template-columns: minmax(0, 1fr) 22rem;
      align-items: start;
      gap: var(--space-6);
    }
  }
</style>
