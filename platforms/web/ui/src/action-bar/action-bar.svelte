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
  /* A panel of the bar's material floating over the column's foot: whatever the page says
     about the action (a status, a count) sits in it on the leading edge, the buttons on the
     trailing one. It stays inside the column, so it never reaches past the window. */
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
    box-shadow: var(--card-elevation-hero);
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
