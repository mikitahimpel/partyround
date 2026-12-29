<script lang="ts">
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import { Exit } from "effect";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { signalDeckAtom } from "@partyround/client-session";
  import type { Deck, DeckLocale } from "@partyround/game-signal";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { haptic } from "$lib/modules/game/core";

  type Props = {
    roomCode: string;
    locale: DeckLocale;
    disabled: boolean;
    onDeck: (deck: Deck) => void;
  };

  let { roomCode, locale, disabled, onDeck }: Props = $props();

  const THEME_MAX_LENGTH = 200;

  let theme = $state("");

  const generate = useAtomAction(signalDeckAtom);
  const trimmed = $derived(theme.trim());

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (trimmed.length === 0 || generate.isRunning) return;
    const exit = await generate.trigger({
      params: { code: roomCode },
      payload: { theme: trimmed, locale },
    });
    if (Exit.isFailure(exit)) {
      haptic("failure");
      toast.error(causeMessage(exit.cause, m.game_signal_ai_failed()));
      return;
    }
    haptic("success");
    if (exit.value.source === "built-in") toast(m.game_signal_ai_fallback());
    onDeck(exit.value.deck);
    theme = "";
  }
</script>

<form class="ai-deck" onsubmit={submit}>
  <label for="signal-theme">{m.game_signal_ai_label()}</label>
  <div class="ai-deck__row">
    <Input
      id="signal-theme"
      bind:value={theme}
      maxlength={THEME_MAX_LENGTH}
      placeholder={m.game_signal_ai_placeholder()}
      autocomplete="off"
      disabled={disabled || generate.isRunning}
    />
    <Button
      type="submit"
      variant="secondary"
      disabled={disabled || generate.isRunning || trimmed.length === 0}
    >
      <Sparkles />
      {generate.isRunning ? m.game_signal_ai_generating() : m.game_signal_ai_button()}
    </Button>
  </div>
</form>

<style>
  .ai-deck {
    display: grid;
    gap: var(--space-2);
  }

  label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .ai-deck__row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .ai-deck__row :global(input) {
    flex: 1 1 14rem;
  }
</style>
