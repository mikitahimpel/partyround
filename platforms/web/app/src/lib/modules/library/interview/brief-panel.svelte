<script lang="ts">
  import { Check } from "@lucide/svelte";
  import type { BriefView } from "@partyround/client-session";
  import type { GameModeId } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
  import { rowValue, topicLabel } from "./brief-labels";

  type Props = {
    gameId: GameModeId;
    view: BriefView;
    /** A turn is running; asking for the pack waits for it. */
    busy: boolean;
    onWriteNow: () => void;
  };

  let { gameId, view, busy, onWriteNow }: Props = $props();
</script>

<!-- "Your pack so far": what the interview has settled, the topic it asks about now, and a way
     to have the pack written before every question is answered. -->
<aside class="brief" aria-labelledby="brief-title">
  <header class="brief__head">
    <Mark name={gameId} size="var(--space-11)" />
    <div class="brief__heading">
      <h2 id="brief-title" class="brief__title">{m.library_brief_title()}</h2>
      <p class="brief__progress-line">
        {m.library_brief_progress({ answered: view.answered, total: view.total })}
      </p>
    </div>
  </header>

  <div
    class="brief__meter"
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={view.total}
    aria-valuenow={view.answered}
    aria-label={m.library_brief_title()}
  >
    <span class="brief__meter-fill" style:--answered={view.answered / view.total}></span>
  </div>

  <dl class="brief__rows">
    {#each view.rows as row (row.topic)}
      <div class="brief__row" data-state={row._tag}>
        <dt class="brief__topic">{topicLabel(row.topic)}</dt>
        <dd class="brief__value">{rowValue(row, gameId)}</dd>
        <span class="brief__mark" aria-hidden="true">
          {#if row._tag === "Decided"}
            <Check strokeWidth={2.25} />
          {:else if row._tag === "Asking"}
            <span class="brief__dot"></span>
          {/if}
        </span>
      </div>
    {/each}
  </dl>

  <footer class="brief__foot">
    <span class="brief__foot-line">{m.library_brief_write_prompt()}</span>
    <!-- Once the AI knows enough, writing the pack becomes the next step. -->
    <Button
      variant={view.readyToWrite ? "default" : "outline"}
      disabled={busy || !view.canWriteNow}
      onclick={onWriteNow}
    >
      {m.library_brief_write_now()}
    </Button>
  </footer>
</aside>

<style>
  .brief {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .brief__head {
    display: flex;
    align-items: center;
    gap: var(--space-3_5);
    padding: var(--space-5) var(--card-padding) var(--space-4);
  }

  .brief__heading {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .brief__title {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .brief__progress-line {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .brief__meter {
    height: var(--space-1);
    margin: 0 var(--card-padding) var(--space-2);
    overflow: hidden;
    background: var(--color-fill);
    border-radius: var(--pill-radius);
  }

  .brief__meter-fill {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--color-primary);
    border-radius: inherit;
    transform: scaleX(var(--answered));
    transform-origin: left;
    transition: transform var(--duration-base) var(--ease-out);
  }

  .brief__rows {
    display: grid;
    margin: 0;
  }

  .brief__row {
    display: grid;
    grid-template-columns: minmax(6rem, 2fr) minmax(0, 3fr) var(--space-5);
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-12);
    padding: var(--space-2) var(--card-padding);
    border-top: 1px solid var(--color-border);
  }

  .brief__row[data-state="Asking"] {
    background: var(--color-accent-soft);
  }

  .brief__topic {
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }

  .brief__value {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    overflow-wrap: anywhere;
  }

  .brief__row[data-state="Asking"] .brief__value {
    color: var(--color-accent-text);
  }

  .brief__row[data-state="Open"] .brief__value,
  .brief__row[data-state="Assumed"] .brief__value {
    color: var(--color-foreground-subtle);
    font-weight: var(--font-weight-regular);
  }

  .brief__mark {
    display: grid;
    place-items: center;
    color: var(--color-success);
  }

  .brief__mark :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .brief__dot {
    width: var(--space-2);
    height: var(--space-2);
    background: var(--color-accent);
    border-radius: var(--pill-radius);
  }

  .brief__foot {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin-top: auto;
    padding: var(--space-4) var(--card-padding);
    border-top: 1px solid var(--color-border);
  }

  .brief__foot-line {
    flex: 1;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  @media (prefers-reduced-motion: reduce) {
    .brief__meter-fill {
      transition: none;
    }
  }
</style>
