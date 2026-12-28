<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type Props = {
    examples: ReadonlyArray<string>;
    disabled: boolean;
    onPick: (example: string) => void;
  };
  let { examples, disabled, onPick }: Props = $props();
</script>

<div class="chat-empty">
  <span class="chat-empty__eyebrow">{m.game_quiz_chat_kicker()}</span>
  <p class="chat-empty__invite">{m.game_quiz_chat_empty_invite()}</p>
  <div class="chat-empty__examples">
    {#each examples as example (example)}
      <button type="button" class="chat-empty__example" onclick={() => onPick(example)} {disabled}>
        {example}
      </button>
    {/each}
  </div>
</div>

<style>
  .chat-empty {
    display: grid;
    justify-items: start;
    gap: var(--space-3);
  }

  .chat-empty__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .chat-empty__invite {
    max-width: 34ch;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .chat-empty__examples {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .chat-empty__example {
    min-height: var(--space-8);
    padding: 0 var(--space-3);
    color: var(--color-foreground-muted);
    font: inherit;
    font-size: var(--text-callout);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  @media (hover: hover) and (pointer: fine) {
    .chat-empty__example:hover:not(:disabled) {
      color: var(--color-foreground);
      background: var(--color-fill-hover);
    }
  }

  .chat-empty__example:active:not(:disabled) {
    transform: scale(0.97);
  }

  .chat-empty__example:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .chat-empty__example:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @media (pointer: coarse) {
    .chat-empty__example {
      min-height: var(--space-11);
    }
  }
</style>
