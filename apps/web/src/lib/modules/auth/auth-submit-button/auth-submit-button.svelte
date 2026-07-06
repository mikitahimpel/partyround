<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "$lib/ui/components/button";

  type Props = {
    disabled?: boolean;
    children: Snippet;
    class?: string;
    "aria-describedby"?: string;
  };

  let {
    disabled = false,
    children,
    class: className = "",
    "aria-describedby": ariaDescribedby,
  }: Props = $props();
</script>

<Button
  type="submit"
  size="lg"
  {disabled}
  class={`auth-submit-button ${className}`}
  aria-describedby={ariaDescribedby}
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

  :global(.auth-submit-button.auth-submit-button:disabled) {
    opacity: 1;
    color: rgba(16, 16, 20, 0.62);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0.5)),
      rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.12);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.74),
      0 10px 24px rgba(16, 16, 20, 0.045);
  }

  :global(.auth-submit-button.auth-submit-button:disabled svg) {
    color: rgba(16, 16, 20, 0.34);
  }

  :global(.auth-submit-button:focus-visible) {
    outline: 2px solid rgba(255, 255, 255, 0.85);
    outline-offset: 2px;
  }
</style>
