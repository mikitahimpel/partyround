<script lang="ts">
  import type { Snippet } from "svelte";
  import { floatOnPhone } from "./float-on-phone";

  type Props = {
    label: string;
    children: Snippet;
    side?: Snippet;
    actions?: Snippet;
    centered?: boolean;
  };

  let { label, children, side, actions, centered = false }: Props = $props();
</script>

<section
  class={["signal-phase", side && "has-side", actions && "has-actions", centered && "is-centered"]}
  aria-label={label}
>
  <div class="signal-phase__main">
    {@render children()}
  </div>
  {#if side}
    <aside class="signal-phase__side">
      {@render side()}
    </aside>
  {/if}
  {#if actions}
    <div class="signal-phase__actions" {@attach floatOnPhone}>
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
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  /* Room for the floating action bar, so the last row of the board can scroll above it. */
  .signal-phase.has-actions {
    padding-bottom: var(--space-24);
  }

  /* The main action stays under the thumb on a phone: a translucent bar the board scrolls under. */
  .signal-phase__actions {
    position: fixed;
    inset: auto 0 0;
    z-index: 40;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4) calc(var(--space-3) + env(safe-area-inset-bottom));
    background: color-mix(in oklch, var(--color-background) 82%, transparent);
    backdrop-filter: blur(16px) saturate(160%);
    border-top: 1px solid var(--color-border);
  }

  .signal-phase__actions :global(.btn) {
    flex: 1 1 auto;
  }

  @media (min-width: 640px) {
    .signal-phase.has-actions {
      padding-bottom: var(--space-4);
    }

    .signal-phase__actions {
      position: static;
      padding: 0;
      background: none;
      backdrop-filter: none;
      border-top: 0;
    }

    .signal-phase__actions :global(.btn) {
      flex: 0 0 auto;
    }

    .signal-phase.is-centered .signal-phase__actions {
      justify-content: center;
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
