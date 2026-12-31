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
  /* Backwards, not both: a finished animation that kept its last frame would leave a transform
     on the stage, and a transformed ancestor becomes the box a fixed element is placed in. The
     lobby's bar, docked to the screen's foot on a phone, then sat at the foot of the stage, below
     the fold. */
  .phase-stage {
    animation: phase-stage-enter var(--duration-enter) var(--ease-out) backwards;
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
