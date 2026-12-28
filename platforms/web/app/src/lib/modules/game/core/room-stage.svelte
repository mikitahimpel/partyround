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
    animation: phase-stage-enter var(--duration-enter) var(--ease-out) both;
  }

  @keyframes phase-stage-enter {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .phase-stage {
      animation: none;
    }
  }
</style>
