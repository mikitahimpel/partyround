<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div class="lobby-status {className}">{@render children()}</div>

<style>
  .lobby-status {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    overflow: hidden;
    background: rgba(255, 255, 255, 0.68);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 14px 36px rgba(16, 16, 20, 0.055),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
  }

  @media (max-width: 640px) {
    .lobby-status {
      grid-template-columns: 1fr;
    }
  }
</style>
