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

<!-- Sticks to the bottom of the page column as a floating panel. -->
<div class="action-bar {className ?? ''}" data-slot="action-bar" role="group" aria-label={label}>
  {#if secondary}<div class="action-bar__secondary">{@render secondary()}</div>{/if}
  <div class="action-bar__primary">{@render children()}</div>
</div>

<style>
  /* A capsule of the bar's material floating over the column's foot: whatever the page says
     about the action (a status, a count) sits in it on the leading edge, the buttons on the
     trailing one. With nothing to say (no status, only buttons) it hugs its buttons at the
     trailing edge instead of spreading an empty slab. Its buttons are standard controls,
     whatever size the page asked for, and it has no edge line: a soft shadow lifts it. */
  .action-bar {
    position: sticky;
    z-index: 10;
    bottom: calc(var(--action-bar-inset) + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--action-bar-inset);
    padding: var(--action-bar-padding) var(--action-bar-padding) var(--action-bar-padding)
      var(--action-bar-padding-leading);
    border-radius: var(--action-bar-radius);
    background: var(--material-bar);
    -webkit-backdrop-filter: var(--material-blur);
    backdrop-filter: var(--material-blur);
    box-shadow: var(--shadow-md);
  }
  .action-bar:not(:has(.action-bar__secondary > :global(:not(button, input[type="file"])))) {
    justify-self: end;
    align-self: end;
    width: fit-content;
    max-width: 100%;
    margin-left: auto;
    padding-left: var(--action-bar-padding);
  }
  .action-bar :global(.btn[data-slot="button"]) {
    --btn-height: var(--control-height-md);
    padding: 0 var(--space-5);
    font-size: var(--text-body);
  }
  @media (prefers-reduced-transparency: reduce) {
    .action-bar {
      background: var(--color-surface-raised);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
  .action-bar__secondary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  /* Main buttons that don't fit one row take a row each, rather than widening the bar. */
  .action-bar__primary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-left: auto;
  }
  /* On a phone the main action takes the rest of the row, or a row of its own when the
     secondary actions leave it too little. */
  @media (max-width: 479px) {
    .action-bar:not(:has(.action-bar__secondary > :global(:not(button, input[type="file"])))) {
      justify-self: stretch;
      width: auto;
      margin-left: 0;
    }
    .action-bar__primary {
      flex: 1 1 10rem;
    }
    .action-bar__primary > :global(*) {
      flex: 1;
    }
  }
</style>
