<script lang="ts">
  import type { Snippet } from "svelte";
  import type { GameSetup } from "@partyround/client-session";
  import { Mark } from "$lib/components/mark";
  import { packSizeLabel } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    setup: GameSetup;
    isHost: boolean;
    /** The host's "Change game setup"; guests see the row without it. */
    action?: Snippet;
  };

  let { setup, isHost, action }: Props = $props();

  const title = $derived.by(() => {
    if (setup._tag === "NightGame") return setup.packTitle;
    if (setup._tag === "Pack") return setup.title;
    return m.lobby_setup_no_pack();
  });

  const summary = $derived.by(() => {
    if (setup._tag === "NightGame") {
      const { nightTitle: title, position, total } = setup;
      return m.room_plan_progress({ title, position, total });
    }
    if (setup._tag === "Pack") return packSizeLabel(setup.count, setup.unit);
    return isHost ? m.lobby_setup_no_pack_host() : m.lobby_setup_no_pack_guest();
  });
</script>

<section class="setup" aria-label={m.lobby_setup_title()}>
  <span class="setup__mark"><Mark name={setup.gameId} size="var(--space-11)" /></span>
  <div class="setup__text">
    <span class="setup__title">{title}</span>
    <span class="setup__summary">{summary}</span>
  </div>
  {#if action && isHost}<div class="setup__action">{@render action()}</div>{/if}
</section>

<style>
  .setup {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    /* As tall with its mark as without it (a narrow phone hides the host's), so the row never
       changes height between the skeleton and the room. */
    min-height: calc(var(--space-11) + 2 * var(--space-3));
    padding: var(--space-3) var(--space-4) var(--space-3) var(--space-3);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  .setup__text {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .setup__title {
    overflow: hidden;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* One line in every state, so loading a pack never changes the row's height. */
  .setup__summary {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  /* The host's buttons: "Change", and for a quiz "New quiz" before it. */
  .setup__action {
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }

  .setup__mark {
    display: contents;
  }

  /* On the narrowest phones the host's row needs the room for its words and its button; the
     band above already names the game. */
  @media (max-width: 25rem) {
    .setup:has(.setup__action) .setup__mark {
      display: none;
    }

    /* Without the mark the title leads the row, so it keeps the card's padding. */
    .setup:has(.setup__action) {
      padding-left: var(--card-padding);
    }
  }

  @media (min-width: 768px) {
    .setup {
      gap: var(--space-4);
      padding: var(--space-5) var(--space-6) var(--space-5) var(--space-5);
    }
  }
</style>
