<script lang="ts">
  import { untrack } from "svelte";
  import Play from "@lucide/svelte/icons/play";
  import {
    MAX_CYCLES,
    MIN_CYCLES,
    MIN_PLAYERS,
    type Deck,
    type DeckLocale,
    type SignalAction,
    type SignalModel,
  } from "@partyround/game-signal";
  import { LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import { haptic } from "$lib/modules/game/core";
  import PhaseLayout from "../phases/phase-layout.svelte";
  import AiDeckForm from "./ai-deck-form.svelte";
  import DeckPicker from "./deck-picker.svelte";
  import { deckLanguage, deckTitle } from "./deck-title";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "Setup" }>;
    roomCode: string;
    isHost: boolean;
    playerCount: number;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, roomCode, isHost, playerCount, isSending, onAction }: Props = $props();

  // The deck language is the host's browsing choice; it starts at the current deck's language.
  let locale = $state<DeckLocale>(untrack(() => model.deck.locale));

  const cycleOptions = Array.from({ length: MAX_CYCLES - MIN_CYCLES + 1 }, (_, index) => {
    const cycles = MIN_CYCLES + index;
    return { value: String(cycles), label: m.game_signal_setup_cycles_option({ count: cycles }) };
  });

  const enoughPlayers = $derived(playerCount >= MIN_PLAYERS);
  const totalRounds = $derived(playerCount * model.cycles);

  function pickDeck(deck: Deck) {
    haptic("select");
    onAction({ _tag: "PickDeck", deck });
  }

  function setCycles(value: string) {
    const cycles = Number(value);
    if (cycles === model.cycles) return;
    haptic("select");
    onAction({ _tag: "SetCycles", cycles });
  }

  function begin() {
    haptic("commit");
    onAction({ _tag: "Begin" });
  }
</script>

<PhaseLayout label={m.game_signal_phase_setup()} actions={isHost ? beginAction : undefined}>
  <header class="setup__header">
    <span class="setup__kicker">{m.game_signal_setup_kicker()}</span>
    <h2>{isHost ? m.game_signal_setup_host_title() : m.game_signal_setup_guest_title()}</h2>
    <p>{m.game_signal_setup_rules()}</p>
  </header>

  {#if isHost}
    <!-- A deck from a pack or the AI is not among the built-in cards, so name it here. -->
    <p class="setup__current">
      {m.game_signal_setup_deck_label()}: <strong>{deckTitle(model.deck)}</strong>
      · {deckLanguage(model.deck.locale)}
    </p>
    <DeckPicker
      selected={model.deck}
      {locale}
      disabled={isSending}
      onLocaleChange={(next) => (locale = next)}
      onPick={pickDeck}
    />
    <AiDeckForm {roomCode} {locale} disabled={isSending} onDeck={pickDeck} />
    <div class="setup__cycles">
      <div>
        <h3>{m.game_signal_setup_cycles_title()}</h3>
        <p>{m.game_signal_setup_rounds_total({ count: totalRounds })}</p>
      </div>
      <SegmentedControl
        options={cycleOptions}
        value={String(model.cycles)}
        label={m.game_signal_setup_cycles_title()}
        onValueChange={setCycles}
      />
    </div>
  {:else}
    <dl class="setup__summary">
      <div>
        <dt>{m.game_signal_setup_deck_label()}</dt>
        <dd>{deckTitle(model.deck)} · {deckLanguage(model.deck.locale)}</dd>
      </div>
      <div>
        <dt>{m.game_signal_setup_cycles_title()}</dt>
        <dd>{m.game_signal_setup_rounds_total({ count: totalRounds })}</dd>
      </div>
    </dl>
    <LoadingState>{m.game_signal_setup_waiting()}</LoadingState>
  {/if}
</PhaseLayout>

{#snippet beginAction()}
  {#if !enoughPlayers}
    <span class="setup__hint">{m.game_signal_setup_need_players({ count: MIN_PLAYERS })}</span>
  {/if}
  <Button size="lg" disabled={!enoughPlayers || isSending} onclick={begin}>
    <Play />
    {m.game_signal_setup_begin_button()}
  </Button>
{/snippet}

<style>
  .setup__header {
    display: grid;
    gap: var(--space-2);
  }

  /* The app's one eyebrow style, as in AppPageHeader. */
  .setup__kicker {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  h2 {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    letter-spacing: var(--text-title-1--letter-spacing);
    line-height: var(--text-title-1--line-height);
  }

  .setup__current {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .setup__current strong {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
  }

  .setup__header p {
    max-width: 60ch;
    margin: 0;
    color: var(--color-foreground-muted);
    line-height: var(--leading-relaxed);
  }

  .setup__cycles {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  h3 {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }

  .setup__cycles p {
    margin: var(--space-0_5) 0 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }

  .setup__summary {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .setup__summary div {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
  }

  dt {
    color: var(--color-foreground-muted);
  }

  dd {
    margin: 0;
    font-weight: var(--font-weight-semibold);
    text-align: right;
  }

  .setup__hint {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }
</style>
