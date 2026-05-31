<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    variant?: "default" | "landing" | "auth";
    class?: string;
    children: Snippet;
  };
  let { variant = "default", class: className = "", children }: Props = $props();
</script>

<main class="public-stage public-stage--{variant} {className}">
  {@render children()}
</main>

<style>
  .public-stage {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    overflow: hidden;
    color: #101014;
    background:
      radial-gradient(circle at 13% 18%, rgba(255, 116, 79, 0.14), transparent 22rem),
      radial-gradient(circle at 86% 16%, rgba(35, 183, 210, 0.16), transparent 24rem),
      radial-gradient(circle at 78% 82%, rgba(132, 92, 255, 0.1), transparent 20rem),
      linear-gradient(135deg, #fbfbf8 0%, #f0f1ec 46%, #e8edf0 100%);
  }

  .public-stage--default::before {
    position: absolute;
    inset: 0;
    z-index: -2;
    content: "";
    background-image:
      linear-gradient(rgba(16, 16, 20, 0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(16, 16, 20, 0.055) 1px, transparent 1px);
    background-position: center;
    background-size: 52px 52px;
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.75), transparent 88%);
  }

  .public-stage--default::after,
  .public-stage--landing::after {
    position: absolute;
    right: -8rem;
    bottom: -18rem;
    z-index: -1;
    width: min(58rem, 78vw);
    height: min(58rem, 78vw);
    content: "";
    background:
      linear-gradient(135deg, rgba(16, 16, 20, 0.08), rgba(16, 16, 20, 0)),
      radial-gradient(circle, rgba(255, 255, 255, 0.66), rgba(255, 255, 255, 0));
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .public-stage--landing,
  .public-stage--auth {
    background:
      radial-gradient(circle at 76% 58%, rgba(35, 183, 210, 0.14), transparent 22rem),
      radial-gradient(circle at 18% 28%, rgba(255, 106, 61, 0.1), transparent 18rem),
      radial-gradient(circle at 82% 78%, rgba(245, 215, 92, 0.08), transparent 16rem),
      linear-gradient(145deg, #fbfaf6 0%, #f0f2ec 52%, #e7eef0 100%);
  }

  .public-stage--auth {
    height: 100dvh;
    min-height: 100dvh;
    max-height: 100dvh;
    overflow: hidden;
  }

  @media (max-height: 520px) {
    .public-stage--auth :global(.public-nav) {
      padding-block: 0.5rem;
    }
  }

  .public-stage--landing::before {
    position: absolute;
    inset: 0;
    z-index: -2;
    content: "";
    opacity: 0.34;
    background-image:
      radial-gradient(circle at center, rgba(16, 16, 20, 0.08) 1px, transparent 1.5px),
      linear-gradient(rgba(16, 16, 20, 0.025) 1px, transparent 1px);
    background-size:
      28px 28px,
      100% 58px;
  }

</style>
