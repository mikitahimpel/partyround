<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div data-slot="card" class="game-form-card {className}">
  {@render children()}
</div>

<style>
  .game-form-card {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(100%, 30rem);
    overflow: hidden;
    margin-inline: auto;
    color: var(--card-foreground);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.64)),
      rgba(255, 255, 255, 0.72);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
  }

  .game-form-card :global([data-slot="card-header"]) {
    padding: 1rem 1rem 0.72rem;
  }

  .game-form-card :global([data-slot="card-content"]) {
    padding: 0 1rem 1rem;
  }
</style>
