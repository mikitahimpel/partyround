<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    variant?: "default" | "cyan" | "yellow";
    children: Snippet;
  };
  let { variant = "default", children }: Props = $props();
</script>

<span class="public-kicker public-kicker--{variant}">{@render children()}</span>

<style>
  .public-kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    width: fit-content;
    padding: 0.38rem 0.58rem;
    color: rgba(16, 16, 20, 0.72);
    font-size: 0.72rem;
    font-weight: 780;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
    background: rgba(255, 255, 255, 0.66);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 999px;
    box-shadow: 0 12px 32px rgba(16, 16, 20, 0.06);
  }

  .public-kicker::before {
    width: 0.42rem;
    height: 0.42rem;
    content: "";
    background: #ff6a3d;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.14);
  }

  .public-kicker--cyan::before {
    background: #23b7d2;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.16);
  }

  .public-kicker--yellow::before {
    background: #f5d75c;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
  }
</style>
