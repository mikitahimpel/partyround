<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    label: string;
    children: Snippet;
    side?: Snippet;
    actions?: Snippet;
  };

  let { label, children, side, actions }: Props = $props();
</script>

<section class={["signal-phase", side && "has-side"]} aria-label={label}>
  <div class="signal-phase__main">
    {@render children()}
  </div>
  {#if side}
    <aside class="signal-phase__side">
      {@render side()}
    </aside>
  {/if}
  {#if actions}
    <div class="signal-phase__actions">
      {@render actions()}
    </div>
  {/if}
</section>

<style>
  .signal-phase {
    display: grid;
    gap: var(--space-6);
    min-width: 0;
    padding-bottom: var(--space-4);
  }

  .signal-phase__main {
    display: grid;
    align-content: start;
    gap: var(--space-5);
    min-width: 0;
  }

  .signal-phase__side {
    align-self: start;
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  /* The main action stays under the thumb on a phone: a translucent bar the board scrolls under. */
  .signal-phase__actions {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-3);
    margin-inline: calc(var(--space-4) * -1);
    padding: var(--space-3) var(--space-4) calc(var(--space-3) + env(safe-area-inset-bottom));
    background: color-mix(in oklch, var(--color-background) 82%, transparent);
    backdrop-filter: blur(16px) saturate(160%);
    border-top: 1px solid var(--color-border);
  }

  .signal-phase__actions :global(.btn) {
    flex: 1 1 auto;
  }

  @media (min-width: 640px) {
    .signal-phase__actions {
      position: static;
      margin-inline: 0;
      padding: 0;
      background: none;
      backdrop-filter: none;
      border-top: 0;
    }

    .signal-phase__actions :global(.btn) {
      flex: 0 0 auto;
    }
  }

  @media (min-width: 1024px) {
    .signal-phase.has-side {
      grid-template-columns: minmax(0, 1fr) 20rem;
      align-items: start;
    }

    .signal-phase.has-side .signal-phase__actions {
      grid-column: 1;
    }

    .signal-phase.has-side .signal-phase__side {
      grid-column: 2;
      grid-row: 1 / span 2;
      position: sticky;
      top: var(--space-6);
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .signal-phase__actions {
      background: var(--color-background);
      backdrop-filter: none;
    }
  }
</style>
