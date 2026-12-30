<script lang="ts">
  import type { FinalPrompt, Prompt } from "@partyround/game-board";
  import { Badge } from "@partyround/ui/badge";
  import { Section } from "@partyround/ui/section";
  import { Value } from "@partyround/ui/value";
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

  const where = $derived("value" in prompt ? `${prompt.theme} · ${prompt.value}` : prompt.theme);
</script>

<!-- The question is what the room reads: it leads, under a quiet line naming its theme and
     price. The answer, once the host may see it, is a value shown, not a field. -->
<Section>
  <div class="question-card__where">
    <span class="question-card__theme">{where}</span>
    {#if special}<Badge variant="accent">{special}</Badge>{/if}
  </div>
  {#if prompt.image}
    <PackImage image={prompt.image} />
  {/if}
  <h2 class="question-card__question">{prompt.question}</h2>
  {#if answer !== null}
    <div aria-live="polite">
      <Value label={m.game_board_answer()} size="lg">{answer}</Value>
    </div>
  {/if}
</Section>

<style>
  .question-card__where {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .question-card__theme {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .question-card__question {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
    text-wrap: pretty;
  }
</style>
