<script lang="ts">
  import { ArrowLeft, RotateCw, TriangleAlert } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    backHref: string;
    onRetry: () => void;
  };

  let { backHref, onRetry }: Props = $props();
</script>

<section class="room-error" role="alert">
  <span class="room-error__icon" aria-hidden="true"><TriangleAlert strokeWidth={1.75} /></span>
  <h2 class="room-error__title">{m.room_load_error_title()}</h2>
  <p class="room-error__copy">{m.room_layout_load_error()}</p>
  <div class="room-error__actions">
    <Button variant="outline" href={backHref}>
      <ArrowLeft />
      {m.room_layout_back_to_dashboard()}
    </Button>
    <Button onclick={onRetry}>
      <RotateCw />
      {m.room_load_error_retry()}
    </Button>
  </div>
</section>

<style>
  /* Across the room's column like every phase, so the room keeps its width when it loads; the
     message stays centred inside. */
  .room-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-10);
    padding: var(--space-8) var(--card-padding);
    text-align: center;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .room-error__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--space-10);
    height: var(--space-10);
    margin-bottom: var(--space-2);
    color: var(--color-danger-text);
    background: var(--color-danger-soft);
    border-radius: var(--card-nested-radius);
  }

  .room-error__icon :global(svg) {
    width: var(--space-5);
    height: var(--space-5);
  }

  .room-error__title {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .room-error__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .room-error__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
</style>
