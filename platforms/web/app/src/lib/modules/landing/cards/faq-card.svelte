<script lang="ts">
  import type { Snippet } from "svelte";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";

  type Props = {
    question: string;
    children: Snippet;
  };
  let { question, children }: Props = $props();
</script>

<details class="faq-card">
  <summary>
    <span>{question}</span>
    <ChevronDown class="faq-card__chevron" aria-hidden="true" />
  </summary>
  <div class="faq-card__answer">
    {@render children()}
  </div>
</details>

<style>
  .faq-card {
    border-bottom: 1px solid var(--color-border);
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
    padding-bottom: var(--space-5);
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
  }

  .faq-card__answer :global(p) {
    max-width: 60ch;
    margin: 0;
  }
</style>
