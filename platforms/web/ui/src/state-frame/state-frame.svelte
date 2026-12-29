<script lang="ts" module>
  export type FrameStatus = "loading" | "empty" | "error" | "ready";
</script>

<script lang="ts">
  import { untrack, type Snippet } from "svelte";

  type Props = {
    status: FrameStatus;
    /** Accessible name of the busy region while loading. */
    loadingLabel: string;
    /**
     * Hides the skeleton for this long, so a load that answers quickly shows no skeleton at all.
     * Only the visible loading state waits; the copy that sizes empty and error never does.
     */
    loadingDelayMs?: number;
    /**
     * The block was empty last time: loading also holds the empty state's footprint, so an
     * empty answer replaces the skeleton without a jump.
     */
    expectEmpty?: boolean;
    /** A skeleton shaped like the content. It also sizes the empty and error states. */
    loading: Snippet;
    empty: Snippet;
    error: Snippet;
    children: Snippet;
    class?: string;
  };

  let {
    status,
    loadingLabel,
    loadingDelayMs = 0,
    expectEmpty = false,
    loading,
    empty,
    error,
    children,
    class: className,
  }: Props = $props();

  let loadingRevealed = $state(untrack(() => loadingDelayMs <= 0));

  $effect(() => {
    if (status !== "loading") {
      loadingRevealed = false;
      return;
    }
    if (loadingDelayMs <= 0) {
      loadingRevealed = true;
      return;
    }
    const timer = setTimeout(() => (loadingRevealed = true), loadingDelayMs);
    return () => clearTimeout(timer);
  });

  // Empty and error sit on top of an invisible copy of the skeleton, so they take exactly the
  // skeleton's footprint at every width and the page below does not move when data arrives.
  const sized = $derived(status === "empty" || status === "error");
</script>

<div
  class="state-frame {className ?? ''}"
  data-slot="state-frame"
  data-status={status}
  aria-busy={status === "loading"}
  aria-label={status === "loading" ? loadingLabel : undefined}
  role={status === "loading" ? "status" : undefined}
>
  {#if sized}
    <div class="state-frame__sizer" data-slot="state-frame-sizer" aria-hidden="true" inert>
      {@render loading()}
    </div>
  {:else if status === "loading" && expectEmpty}
    <div class="state-frame__sizer" data-slot="state-frame-sizer" aria-hidden="true" inert>
      {@render empty()}
    </div>
  {/if}
  <div class="state-frame__layer" data-slot="state-frame-layer">
    {#if status === "loading"}
      {#if loadingRevealed}{@render loading()}{/if}
    {:else if status === "empty"}
      {@render empty()}
    {:else if status === "error"}
      {@render error()}
    {:else}
      {@render children()}
    {/if}
  </div>
</div>

<style>
  .state-frame {
    display: grid;
    grid-template-areas: "state";
  }
  .state-frame__sizer,
  .state-frame__layer {
    display: grid;
    grid-area: state;
    min-width: 0;
  }
  .state-frame__sizer {
    visibility: hidden;
  }
  /* The empty or error card stretches over the whole footprint. */
  .state-frame__layer > :global(*) {
    min-height: 100%;
  }
</style>
