<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Side column at desktop widths; on phones it follows the main column. */
    rail?: Snippet;
    /** Hide the rail on phones when the main column already says the same thing. */
    railOnPhone?: boolean;
    children: Snippet;
  };
  let { rail, railOnPhone = false, children }: Props = $props();
</script>

<div class={["stage-layout", { "has-rail": Boolean(rail) }]}>
  <div class="stage-layout__main">
    {@render children()}
  </div>
  {#if rail}
    <aside class={["stage-layout__rail", { "is-desktop-only": !railOnPhone }]}>
      {@render rail()}
    </aside>
  {/if}
</div>

<style>
  .stage-layout {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
    /* Backwards: a kept last frame would leave a transform that traps a docked bar inside. */
    animation: stage-layout-in var(--duration-enter) var(--ease-out) backwards;
  }

  .stage-layout__main,
  .stage-layout__rail {
    display: grid;
    align-content: start;
    gap: var(--page-gap);
    min-width: 0;
  }

  @media (max-width: 1023px) {
    .stage-layout__rail.is-desktop-only {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .stage-layout.has-rail {
      grid-template-columns: minmax(0, 1fr) var(--rail-width);
      align-items: start;
    }

    .stage-layout__rail {
      position: sticky;
      top: var(--space-6);
    }
  }

  @keyframes stage-layout-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
</style>
