<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Gamepad2 } from "@lucide/svelte";
  import * as m from "$lib/paraglide/messages";
</script>

<div class="empty-room-state">
  <div class="empty-room-state__icon">
    <Gamepad2 />
  </div>
  <div class="empty-room-state__copy">
    <p>{m.dashboard_empty_title()}</p>
    <span>{m.dashboard_empty_subtitle()}</span>
  </div>
  <Button href="/app/room/create" size="lg">{m.dashboard_empty_cta()}</Button>
</div>

<style>
  .empty-room-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5, 1.25rem);
    width: 100%;
    max-width: 32rem;
    margin-inline: auto;
    padding: clamp(2rem, 5vw, 3rem) clamp(1.5rem, 4vw, 2.5rem);
    text-align: center;
    background:
      radial-gradient(120% 120% at 50% 0%, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0)),
      rgba(16, 16, 20, 0.018);
    border: 1px dashed rgba(16, 16, 20, 0.16);
    border-radius: var(--radius);
  }

  .empty-room-state__copy {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .empty-room-state__icon {
    display: grid;
    width: 3rem;
    height: 3rem;
    color: rgba(16, 16, 20, 0.42);
    place-items: center;
    background: rgba(255, 255, 255, 0.7);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius-full);
  }

  .empty-room-state__icon :global(svg) {
    width: 1.5rem;
    height: 1.5rem;
  }

  .empty-room-state__copy p {
    margin: 0;
    color: #101014;
    font-size: 1.05rem;
    font-weight: 740;
  }

  .empty-room-state__copy span {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.92rem;
  }
</style>
