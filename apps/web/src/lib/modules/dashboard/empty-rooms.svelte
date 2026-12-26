<script lang="ts">
  import { DoorOpen } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
</script>

<div class="empty-rooms">
  <span class="empty-rooms__icon" aria-hidden="true"><DoorOpen strokeWidth={1.75} /></span>
  <p class="empty-rooms__title">{m.dashboard_empty_title()}</p>
  <p class="empty-rooms__copy">{m.dashboard_empty_subtitle()}</p>
  <Button href="/app/room/create" variant="outline" class="empty-rooms__action">
    {m.dashboard_empty_cta()}
  </Button>
</div>

<style>
  .empty-rooms {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--space-12) var(--space-6);
    text-align: center;
  }

  .empty-rooms__icon {
    display: grid;
    width: var(--space-11);
    height: var(--space-11);
    place-items: center;
    margin-bottom: var(--space-4);
    color: var(--color-accent-text);
    background: var(--color-accent-soft);
    border-radius: var(--radius-lg);
  }

  .empty-rooms__icon :global(svg) {
    width: var(--space-5);
    height: var(--space-5);
  }

  .empty-rooms__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-body-lg);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body-lg--line-height);
  }

  .empty-rooms__copy {
    margin: var(--space-1) 0 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .empty-rooms :global(.empty-rooms__action) {
    margin-top: var(--space-5);
  }
</style>
