<script lang="ts">
  import type { Snippet } from "svelte";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";

  type Props = {
    question: string;
    children: Snippet;
  };
  let { question, children }: Props = $props();
</script>

<details data-reveal class="faq-card">
  <summary>
    <span>{question}</span>
    <ChevronDown class="faq-card__chevron" aria-hidden="true" />
  </summary>
  <div class="faq-card__answer">
    {@render children()}
  </div>
</details>

<style>
  /* Each question is a row of its own, apart from the next by space, not by a rule. */
  .faq-card {
    padding-inline: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--card-elevation);
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-5) 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-medium);
    letter-spacing: var(--text-title-3--letter-spacing);
    list-style: none;
    cursor: pointer;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary :global(.faq-card__chevron) {
    flex-shrink: 0;
    width: 1.125rem;
    height: 1.125rem;
    color: var(--color-foreground-subtle);
    transition: transform var(--duration-base) var(--ease-out);
  }

  .faq-card[open] summary :global(.faq-card__chevron) {
    transform: rotate(180deg);
  }

  .faq-card__answer {
    padding-bottom: var(--space-6);
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
  }

  .faq-card__answer :global(p) {
    max-width: 60ch;
    margin: 0;
  }
</style>
