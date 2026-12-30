<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    examples: ReadonlyArray<string>;
    disabled: boolean;
    onPick: (example: string) => void;
  };
  let { examples, disabled, onPick }: Props = $props();
</script>

<!-- The card's title already says what this is; the invitation leads, and the examples are
     quiet capsules on its left edge. -->
<div class="chat-empty">
  <p class="chat-empty__invite">{m.game_quiz_chat_empty_invite()}</p>
  <div class="chat-empty__examples">
    {#each examples as example (example)}
      <Button variant="secondary" size="sm" onclick={() => onPick(example)} {disabled}>
        {example}
      </Button>
    {/each}
  </div>
</div>

<style>
  .chat-empty {
    display: grid;
    justify-items: start;
    gap: var(--space-3);
  }

  .chat-empty__invite {
    max-width: 34ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .chat-empty__examples {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
