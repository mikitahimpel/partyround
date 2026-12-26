<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    phase: string;
    children: Snippet;
  };

  let { phase, children }: Props = $props();
</script>

{#key phase}
  <div class="phase-stage">
    {@render children()}
  </div>
{/key}

<style>
  .phase-stage {
    animation: phase-stage-enter 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes phase-stage-enter {
    0% {
      opacity: 0;
      transform: translateY(12px);
    }
    20% {
      opacity: 0;
      transform: translateY(12px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .phase-stage {
      animation: none;
    }
  }
</style>
