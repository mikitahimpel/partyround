<script lang="ts">
  import { page } from "$app/state";
  import { PublicKicker } from "$lib/components/layout";
  import { RoomCreateForm } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  const initialName = $derived(page.url.searchParams.get("name") ?? "");
  const initialMode = $derived(
    page.url.searchParams.get("mode") === "quiz"
      ? ("quiz" as const)
      : ("who-am-i" as const),
  );
</script>

<div class="app-page">
  <section class="create-room-layout">
    <div class="create-room-copy">
      <PublicKicker>{m.room_create_kicker()}</PublicKicker>
      <div class="create-room-headline">
        <h1 class="app-title">{m.room_create_title()}</h1>
        <p class="app-copy">
          {m.room_create_lead()}
        </p>
      </div>
    </div>

    <div class="create-room-panel">
      <div class="create-room-panel__header">
        <h2>{m.room_create_panel_title()}</h2>
        <p>{m.room_create_panel_subtitle()}</p>
      </div>
      <RoomCreateForm {initialName} {initialMode} />
    </div>
  </section>
</div>

<style>
  .create-room-headline > * + * {
    margin-top: var(--space-4);
  }

  .app-page {
    width: min(100%, 76rem);
    margin-inline: auto;
    padding: clamp(1rem, 3vw, 2.25rem) clamp(1rem, 4vw, 2rem) 4rem;
  }

  .app-title {
    max-width: 12ch;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.8rem, 5.6vw, 4.9rem);
    font-weight: 680;
    line-height: 0.94;
    letter-spacing: 0;
    color: #101014;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  .app-copy {
    max-width: 35rem;
    color: rgba(16, 16, 20, 0.65);
    font-size: 1rem;
    line-height: 1.75;
    text-wrap: pretty;
  }

  .create-room-layout {
    display: grid;
    grid-template-columns: minmax(0, 0.92fr) minmax(23rem, 0.72fr);
    gap: clamp(1.8rem, 5vw, 5rem);
    align-items: center;
  }

  @media (min-width: 1024px) {
    .create-room-layout {
      min-height: calc(100svh - 8rem);
    }
  }

  .create-room-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1.2rem;
  }

  .create-room-panel {
    padding: clamp(1.15rem, 3vw, 1.7rem);
    border-radius: var(--radius);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.68)),
      rgba(255, 255, 255, 0.74);
    box-shadow:
      0 26px 78px rgba(16, 16, 20, 0.13),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
  }

  .create-room-panel__header {
    display: grid;
    gap: 0.95rem;
    margin-bottom: 1.25rem;
  }

  .create-room-panel__header h2 {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2rem;
    font-weight: 650;
    line-height: 1;
    letter-spacing: 0;
  }

  .create-room-panel__header p {
    margin-top: 0.35rem;
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.92rem;
    line-height: 1.6;
  }

  @media (max-width: 1023px) {
    .create-room-layout {
      grid-template-columns: 1fr;
      min-height: auto;
    }
  }

  @media (max-width: 640px) {
    .app-page {
      padding-inline: 1rem;
    }

    .app-title {
      max-width: 100%;
      font-size: 2.65rem;
    }

    .app-copy {
      font-size: 0.96rem;
      line-height: 1.65;
    }
  }
</style>
