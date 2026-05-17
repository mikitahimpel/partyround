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
  <summary class={summaryClass}>{question}</summary>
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
    list-style: none;
  }

  .faq-card summary::-webkit-details-marker {
    display: none;
  }
</style>
