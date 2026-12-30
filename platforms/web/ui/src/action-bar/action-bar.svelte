<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Quieter actions on the leading edge (import, export, delete). */
    secondary?: Snippet;
    /** The main action, on the trailing edge. */
    children: Snippet;
    label?: string;
    class?: string;
  };

  let { secondary, children, label, class: className }: Props = $props();
</script>

<!-- Sticks to the bottom of the page column. Its buttons are outlined, not ghost, so their
     visible edge sits on the same line as the fields above. -->
<div class="action-bar {className ?? ''}" data-slot="action-bar" role="group" aria-label={label}>
  {#if secondary}<div class="action-bar__secondary">{@render secondary()}</div>{/if}
  <div class="action-bar__primary">{@render children()}</div>
</div>

<style>
  .action-bar {
    position: sticky;
    z-index: 10;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block: var(--action-bar-padding)
      calc(var(--action-bar-padding) + env(safe-area-inset-bottom, 0px));
  }
  /* The bar is a translucent material running to the window edges while its content stays on
     the column, so the buttons line up with the fields. Content fades in under its top edge
     instead of meeting a hairline. Pages centre their column, so reaching half the window to
     each side of the bar's centre spans exactly the window: wider would scroll sideways. */
  .action-bar::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: calc(-1 * var(--space-6)) calc(50% - 50vw) 0;
    background: var(--material-bar);
    -webkit-backdrop-filter: var(--material-blur);
    backdrop-filter: var(--material-blur);
    mask-image: linear-gradient(to bottom, transparent, black var(--space-6));
  }
  @media (prefers-reduced-transparency: reduce) {
    .action-bar::before {
      background: var(--color-background);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
  .action-bar__secondary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .action-bar__primary {
    display: flex;
    gap: var(--space-2);
    margin-left: auto;
  }
  /* On a phone the main action takes the rest of the row, or a row of its own when the
     secondary actions leave it too little. */
  @media (max-width: 479px) {
    .action-bar__primary {
      flex: 1 1 10rem;
    }
    .action-bar__primary > :global(*) {
      flex: 1;
    }
  }
</style>
