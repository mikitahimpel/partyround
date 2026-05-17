<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Gamepad2 } from "@lucide/svelte";
  import { PublicPanel } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
</script>

<PublicPanel class="empty-room-state">
  <div class="empty-room-state__icon">
    <Gamepad2 />
  </div>
  <div class="empty-room-state__copy">
    <p>{m.dashboard_empty_title()}</p>
    <span>{m.dashboard_empty_subtitle()}</span>
  </div>
  <Button href="/app/room/create">{m.dashboard_empty_cta()}</Button>
</PublicPanel>

<style>
  .empty-room-state__copy {
    text-align: center;
  }
  .empty-room-state__copy > * + * {
    margin-top: var(--space-1);
  }

  :global(.empty-room-state) {
    display: flex;
    min-height: 16rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: clamp(1.75rem, 4vw, 2.5rem);
  }

  .empty-room-state__icon {
    display: grid;
    width: 4rem;
    height: 4rem;
    color: rgba(16, 16, 20, 0.46);
    place-items: center;
    background: rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .empty-room-state__icon :global(svg) {
    width: 2rem;
    height: 2rem;
  }

  :global(.empty-room-state p) {
    color: #101014;
    font-size: 1.05rem;
    font-weight: 740;
  }

  :global(.empty-room-state span) {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.92rem;
  }
</style>
