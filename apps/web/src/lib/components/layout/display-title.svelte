<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    as?: "h1" | "h2";
    class?: string;
    children: Snippet;
  };
  let { as: tag = "h1", class: className = "", children }: Props = $props();
</script>

{#if tag === "h2"}
  <h2 class="display-title {className}">{@render children()}</h2>
{:else}
  <h1 class="display-title {className}">{@render children()}</h1>
{/if}

<style>
  .display-title {
    max-width: 12ch;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(3.6rem, 7vw, 6.25rem);
    font-weight: 680;
    line-height: 0.94;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  @media (max-width: 1023px) {
    .display-title {
      max-width: 11ch;
      font-size: 3.25rem;
    }
  }

  @media (max-width: 640px) {
    .display-title {
      font-size: 2.75rem;
    }
  }
</style>
