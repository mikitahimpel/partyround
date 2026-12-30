<script lang="ts">
  import type { FinalPrompt, Prompt } from "@partyround/game-board";
  import { Badge } from "@partyround/ui/badge";
  import { Section } from "@partyround/ui/section";
  import { PackImage } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { bidName, giftName } from "../name";

  // A board question carries its value and special; the final carries only its theme.
  type Props = { prompt: Prompt | FinalPrompt; answer: string | null };

  let { prompt, answer }: Props = $props();

  const special = $derived.by(() => {
    if (!("special" in prompt) || prompt.special === null) return null;
    return prompt.special === "gift" ? giftName() : bidName();
  });

  const heading = $derived("value" in prompt ? `${prompt.theme} · ${prompt.value}` : prompt.theme);
</script>

<Section title={heading} level={2}>
  {#snippet actions()}
    {#if special}<Badge variant="accent">{special}</Badge>{/if}
  {/snippet}
  {#if prompt.image}
    <PackImage image={prompt.image} />
  {/if}
  <p class="question">{prompt.question}</p>
  {#if answer !== null}
    <div class="answer" aria-live="polite">
      <span class="answer__label">{m.game_board_answer()}</span>
      <span class="answer__text">{answer}</span>
    </div>
  {/if}
</Section>

<style>
  .question {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-title-3--line-height);
  }

  .answer {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3);
    background: var(--color-fill);
    border-radius: var(--control-radius);
  }

  .answer__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .answer__text {
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
  }
</style>
