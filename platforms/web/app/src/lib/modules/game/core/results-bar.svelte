<script lang="ts">
  import type { Snippet } from "svelte";
  import { ActionBar } from "@partyround/ui/action-bar";

  type Props = {
    /** Where the game stands, on the bar's leading edge ("Round 1 done", "Final scores saved"). */
    status: string;
    label: string;
    children: Snippet;
  };

  let { status, label, children }: Props = $props();
</script>

<!-- A results screen's bar, built like the lobby's: what just happened on the leading edge, the
     next steps on the trailing one, across the column right under the results. -->
<ActionBar {label} class="results-bar">
  {#snippet secondary()}
    <span class="results-bar__status" aria-live="polite">{status}</span>
  {/snippet}
  {@render children()}
</ActionBar>

<style>
  :global(.results-bar) {
    flex-wrap: nowrap;
  }

  :global(.results-bar .action-bar__secondary) {
    flex: 1;
    min-width: 0;
  }

  /* One line, so the bar keeps one height whatever the language. */
  .results-bar__status {
    overflow: hidden;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* On a phone the status sits over the buttons, centred, as its own line. */
  @media (max-width: 767px) {
    :global(.results-bar) {
      flex-wrap: wrap;
    }

    :global(.results-bar .action-bar__secondary) {
      flex-basis: 100%;
      justify-content: center;
    }

    :global(.results-bar .action-bar__primary) {
      display: grid;
      flex: 1 1 100%;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      margin-left: 0;
    }
  }
</style>
