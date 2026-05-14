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
  <Button href="/app/room/create">{m.dashboard_empty_cta()}</Button>
</div>

<style>
  .empty-room-state__copy {
    text-align: center;
  }
  .empty-room-state__copy > * + * {
    margin-top: var(--space-1);
  }

  .empty-room-state {
    background:
      radial-gradient(circle at 50% 18%, rgba(35, 183, 210, 0.08), transparent 13rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.58)),
      rgba(255, 255, 255, 0.68);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 18px 48px rgba(16, 16, 20, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    display: flex;
    min-height: 18rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 2rem;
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

  .empty-room-state p {
    color: #101014;
    font-size: 1.05rem;
    font-weight: 740;
  }

  .empty-room-state span {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.92rem;
  }
</style>
