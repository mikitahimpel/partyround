<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    question: string;
    summaryClass?: string;
    children: Snippet;
  };
  let { question, summaryClass = "", children }: Props = $props();
</script>

<details class="faq-card">
  <summary class={summaryClass}>
    <span class="faq-card__question">{question}</span>
    <span class="faq-card__chevron" aria-hidden="true"></span>
  </summary>
  {@render children()}
</details>

<style>
  .faq-card {
    position: relative;
    overflow: hidden;
    padding: 1.25rem;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
    backdrop-filter: blur(18px);
  }

  .faq-card summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    list-style: none;
  }

  .faq-card summary::-webkit-details-marker {
    display: none;
  }

  .faq-card__question {
    min-width: 0;
  }

  .faq-card__chevron {
    display: inline-block;
    flex: none;
    width: 0.65rem;
    height: 0.65rem;
    border-right: 2px solid rgba(16, 16, 20, 0.46);
    border-bottom: 2px solid rgba(16, 16, 20, 0.46);
    transform: rotate(45deg);
    transform-origin: 65% 65%;
    transition: transform 180ms ease;
  }

  .faq-card[open] .faq-card__chevron {
    transform: rotate(-135deg);
  }
</style>
