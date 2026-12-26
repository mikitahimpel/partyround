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
  <div class="faq-card__answer">
    {@render children()}
  </div>
</details>

<style>
  .faq-card {
    position: relative;
    overflow: hidden;
    background:
      linear-gradient(135deg, rgba(255, 255, 255, 0.94), rgba(255, 255, 255, 0.78)),
      rgba(255, 255, 255, 0.86);
    border: 1px solid rgba(16, 16, 20, 0.11);
    border-radius: 1.25rem;
    box-shadow:
      0 8px 24px rgba(16, 16, 20, 0.055),
      inset 0 1px 0 rgba(255, 255, 255, 0.82);
    backdrop-filter: blur(12px);
    transition:
      border-color 160ms ease,
      box-shadow 160ms ease;
  }

  .faq-card summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 4.5rem;
    padding: 1rem 1.15rem 1rem 1.25rem;
    cursor: pointer;
    list-style: none;
    border-radius: inherit;
    transition: background-color 160ms ease;
  }

  .faq-card summary:hover {
    background: rgba(35, 183, 210, 0.045);
  }

  .faq-card summary:focus-visible {
    outline: 3px solid rgba(35, 183, 210, 0.35);
    outline-offset: -3px;
  }

  .faq-card summary::-webkit-details-marker {
    display: none;
  }

  .faq-card__question {
    min-width: 0;
    line-height: 1.2;
    text-wrap: balance;
  }

  .faq-card__chevron {
    position: relative;
    display: grid;
    flex: none;
    width: 2rem;
    height: 2rem;
    place-items: center;
    background: rgba(16, 16, 20, 0.045);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .faq-card__chevron::after {
    width: 0.48rem;
    height: 0.48rem;
    content: "";
    border-right: 2px solid rgba(16, 16, 20, 0.56);
    border-bottom: 2px solid rgba(16, 16, 20, 0.56);
    transform: translateY(-0.1rem) rotate(45deg);
    transition: transform 180ms ease;
  }

  .faq-card[open] {
    border-color: rgba(16, 16, 20, 0.15);
    box-shadow:
      0 12px 30px rgba(16, 16, 20, 0.07),
      inset 0 1px 0 rgba(255, 255, 255, 0.82);
  }

  .faq-card[open] .faq-card__chevron::after {
    transform: translateY(0.12rem) rotate(-135deg);
  }

  .faq-card__answer {
    margin: 0 1.25rem;
    padding: 1rem 0 1.15rem;
    border-top: 1px solid rgba(16, 16, 20, 0.08);
  }

  @media (max-width: 640px) {
    .faq-card {
      border-radius: 1rem;
    }

    .faq-card summary {
      min-height: 4rem;
      padding: 0.85rem 0.85rem 0.85rem 1rem;
    }

    .faq-card__chevron {
      width: 1.8rem;
      height: 1.8rem;
    }

    .faq-card__answer {
      margin-inline: 1rem;
      padding-block: 0.85rem 1rem;
    }
  }
</style>
