<script lang="ts">
  import { Check } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type ReadyStage = "need-more" | "waiting" | "all-ready" | "starting";

  type Props = {
    isAdmin: boolean;
    isReady: boolean;
    allReady: boolean;
    isStarting: boolean;
    needsMore: boolean;
    readyCount: number;
    playerCount: number;
    onReady: () => void;
    onStart: () => void;
  };

  let {
    isAdmin,
    isReady,
    allReady,
    isStarting,
    needsMore,
    readyCount,
    playerCount,
    onReady,
    onStart,
  }: Props = $props();

  const stage: ReadyStage = $derived(
    isStarting ? "starting" : needsMore ? "need-more" : allReady ? "all-ready" : "waiting",
  );

  const STAGE_TITLE = {
    "need-more": () => m.game_lobby_start_need_more(),
    waiting: () => m.game_lobby_start_waiting(),
    "all-ready": () => m.game_lobby_start_ready(),
    starting: () => m.game_lobby_starting_button(),
  } as const satisfies Record<ReadyStage, () => string>;

  const STAGE_NOTE = {
    "need-more": () => m.game_lobby_action_note_need_more(),
    waiting: () => m.game_lobby_action_note_waiting(),
    "all-ready": () => m.game_lobby_action_note_all_ready(),
    starting: () => m.game_lobby_action_note_starting(),
  } as const satisfies Record<ReadyStage, () => string>;

  const readyVariant = $derived(isAdmin || isReady ? "outline" : "default");
  const startLabel = $derived(
    allReady ? m.game_lobby_start_button_aria_ready() : m.game_lobby_start_button_aria_waiting(),
  );
</script>

<section class="ready-card" aria-label={m.game_lobby_status_aria()}>
  <div class="ready-card__status" aria-live="polite">
    <span class="ready-card__dot" data-stage={stage} aria-hidden="true"></span>
    <div class="ready-card__copy">
      <h2 class="ready-card__title">{STAGE_TITLE[stage]()}</h2>
      <p id="lobby-ready-note" class="ready-card__note">{STAGE_NOTE[stage]()}</p>
    </div>
    <span class="ready-card__tally">
      {m.game_lobby_ready_tally({ ready: readyCount, total: playerCount })}
    </span>
  </div>

  <div class={["ready-card__actions", { "has-start": isAdmin }]}>
    <Button
      variant={readyVariant}
      size="lg"
      onclick={onReady}
      disabled={isStarting}
      aria-pressed={isReady}
      aria-describedby="lobby-ready-note"
    >
      {#if isReady}
        <Check aria-hidden="true" />
        {m.game_lobby_status_you_not_ready()}
      {:else}
        {m.game_lobby_ready_button()}
      {/if}
    </Button>
    {#if isAdmin}
      <Button
        size="lg"
        onclick={onStart}
        disabled={!allReady || isStarting}
        aria-label={startLabel}
        aria-describedby="lobby-ready-note"
      >
        {isStarting ? m.game_lobby_starting_button() : m.game_lobby_start_button()}
      </Button>
    {/if}
  </div>
</section>

<style>
  .ready-card {
    display: grid;
    gap: var(--space-5);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .ready-card__status {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--space-3);
  }

  .ready-card__dot {
    width: var(--space-2);
    height: var(--space-2);
    margin-top: var(--space-2);
    background: var(--color-foreground-subtle);
    border-radius: var(--radius-full);
    transition: background-color var(--duration-base) ease;
  }

  .ready-card__dot[data-stage="all-ready"],
  .ready-card__dot[data-stage="starting"] {
    background: var(--color-success);
  }

  .ready-card__dot[data-stage="waiting"] {
    background: var(--color-warning);
  }

  .ready-card__copy {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .ready-card__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .ready-card__note {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .ready-card__tally {
    padding-top: var(--space-0_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .ready-card__actions {
    display: grid;
    gap: var(--space-2);
  }

  .ready-card__actions :global([data-slot="button"]) {
    width: 100%;
  }

  @media (min-width: 640px) {
    .ready-card__actions.has-start {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    }
  }

  @media (min-width: 768px) {
    .ready-card {
      padding: var(--space-6);
    }
  }
</style>
