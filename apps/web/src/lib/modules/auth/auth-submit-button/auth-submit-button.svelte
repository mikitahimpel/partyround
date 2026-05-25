<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "$lib/ui/components/button";

  type Props = {
    disabled?: boolean;
    children: Snippet;
    class?: string;
  };

  let { disabled = false, children, class: className = "" }: Props = $props();
</script>

<Button
  type="submit"
  size="lg"
  {disabled}
  class={`auth-submit-button ${className}`}
>
  {@render children()}
</Button>

<style>
  :global(.auth-submit-button) {
    width: 100%;
    background: #0a0a0c;
    color: #fff;
    font-weight: 700;
    box-shadow: 0 4px 12px rgba(10, 10, 12, 0.18);
  }

  :global(.auth-submit-button:hover:not(:disabled)) {
    background: #1a1a1f;
  }

  :global(.auth-submit-button:active:not(:disabled)) {
    background: #000000;
  }

  :global(.auth-submit-button:focus-visible) {
    outline: 2px solid rgba(255, 255, 255, 0.85);
    outline-offset: 2px;
  }
</style>
