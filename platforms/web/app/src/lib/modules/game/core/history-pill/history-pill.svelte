<script lang="ts">
  import History from "@lucide/svelte/icons/history";
  import { Button } from "@partyround/ui/button";

  type Props = {
    /** The latest question and how it went: "Question 4: right · +300". */
    label: string;
    /** What the whole control opens, for screen readers: "Past questions". */
    opens: string;
    tone: "right" | "wrong" | "quiet";
    onclick: () => void;
  };

  let { label, opens, tone, onclick }: Props = $props();
</script>

<!-- On a phone the pill floats over the page just above the docked bar (or the screen's edge),
     and its slot keeps room at the column's end so the last content scrolls clear of it. -->
<div class="history-pill-slot">
  <Button
    variant="secondary"
    size="sm"
    class="history-pill"
    data-tone={tone}
    aria-label={`${opens}. ${label}`}
    {onclick}
  >
    <History aria-hidden="true" />
    <span class="history-pill__label">{label}</span>
  </Button>
</div>

<style>
  .history-pill-slot {
    display: flex;
    min-block-size: var(--control-height-sm);
  }

  :global(.history-pill) {
    max-inline-size: 100%;
    border-radius: var(--control-radius);
    box-shadow: var(--elevation-raised);
  }

  .history-pill__label {
    min-width: 0;
    overflow-wrap: break-word;
    white-space: normal;
    text-align: start;
  }

  :global(.history-pill[data-tone="right"] svg) {
    color: var(--color-success);
  }

  @media (max-width: 767px) {
    .history-pill-slot {
      justify-content: center;
    }

    :global(.history-pill) {
      position: fixed;
      z-index: 20;
      bottom: calc(
        max(var(--action-bar-live-height, 0px), env(safe-area-inset-bottom)) + var(--space-3)
      );
      /* Centred between the page's gutters at its own width, with the whole row to grow into. */
      inset-inline: var(--page-gutter);
      inline-size: fit-content;
      margin-inline: auto;
    }
  }
</style>
