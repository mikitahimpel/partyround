<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "@partyround/ui/button";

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
  }
</style>
