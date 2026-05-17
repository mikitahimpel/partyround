<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<p class="display-copy {className}">{@render children()}</p>

<style>
  .display-copy {
    max-width: 34rem;
    color: rgba(16, 16, 20, 0.68);
    font-size: 1.08rem;
    line-height: 1.75;
    text-wrap: pretty;
  }

  @media (max-width: 640px) {
    .display-copy {
      font-size: 1rem;
    }
  }
</style>
