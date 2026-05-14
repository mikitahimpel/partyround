<script lang="ts">
  import { ArrowLeft, Sparkles } from "@lucide/svelte";
  import { page } from "$app/state";
  import { RoomCreateForm } from "$lib/modules/room";
  import { Button } from "$lib/ui/components/button";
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
      <Button href="/app/dashboard" variant="ghost" size="sm" class="back-link">
        <ArrowLeft />
        {m.room_create_back_to_rooms()}
      </Button>
      <span class="public-kicker">{m.room_create_kicker()}</span>
      <div class="create-room-headline">
        <h1 class="app-title">{m.room_create_title()}</h1>
        <p class="app-copy">
          {m.room_create_lead()}
        </p>
      </div>
      <div class="create-room-visual" aria-hidden="true">
        <img class="create-room-visual__stack" src="/images/props/question-card-stack.png" alt="" />
        <div class="create-room-visual__label">
          <Sparkles />
          {m.room_create_host_seat_label()}
        </div>
        <div class="create-room-spec">
          <span>{m.room_create_spec_mode_label()}</span>
          <strong>{m.room_create_spec_mode_value()}</strong>
          <span>{m.room_create_spec_seats_label()}</span>
          <strong>{m.room_create_spec_seats_value()}</strong>
        </div>
      </div>
    </div>

    <div class="public-panel public-form-panel create-room-panel">
      <div class="create-room-panel__header">
        <span class="public-kicker">{m.room_create_panel_kicker()}</span>
        <div>
          <h2>{m.room_create_panel_title()}</h2>
          <p>{m.room_create_panel_subtitle()}</p>
        </div>
      </div>
      <RoomCreateForm {initialName} {initialMode} />
    </div>
  </section>
</div>

<style>
  :global(.back-link) {
    width: fit-content;
  }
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

  .create-room-visual {
    position: relative;
    min-height: 18.5rem;
    overflow: hidden;
    background:
      radial-gradient(circle at 68% 34%, rgba(35, 183, 210, 0.2), transparent 13rem),
      radial-gradient(circle at 18% 22%, rgba(255, 106, 61, 0.16), transparent 12rem),
      linear-gradient(145deg, #19191d 0%, #101014 62%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius);
    box-shadow:
      0 30px 86px rgba(16, 16, 20, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.14);
    width: min(100%, 28rem);
    min-height: 16rem;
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

  .create-room-visual__stack {
    position: absolute;
    right: -6%;
    bottom: -14%;
    width: min(78%, 22rem);
    opacity: 0.72;
    filter: brightness(0.82) saturate(0.78) contrast(1.1) hue-rotate(176deg)
      drop-shadow(0 18px 32px rgba(0, 0, 0, 0.28));
    mask-image: radial-gradient(ellipse at 52% 54%, #000 0 58%, transparent 80%);
  }

  .create-room-visual__label {
    position: absolute;
    top: 1rem;
    left: 1rem;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.72rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .create-room-visual__label :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .create-room-spec {
    position: absolute;
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.52rem 1rem;
    padding: 0.84rem;
    color: #fff;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.025)),
      rgba(10, 10, 12, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(22px);
  }

  .create-room-spec span {
    color: rgba(255, 255, 255, 0.58);
    font-size: 0.66rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .create-room-spec strong {
    color: #fff;
    font-size: 0.78rem;
    font-weight: 780;
  }

  .create-room-panel {
    padding: clamp(1.15rem, 3vw, 1.7rem);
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

    .create-room-visual {
      min-height: 13.5rem;
    }

    .create-room-spec {
      right: 0.75rem;
      bottom: 0.75rem;
      left: 0.75rem;
      min-width: 0;
      right: auto;
      width: min(70%, 17rem);
      padding: 0.72rem;
    }

    .create-room-visual__stack {
      top: -0.45rem;
      right: -0.4rem;
      bottom: auto;
      width: min(72%, 18.5rem);
      opacity: 0.82;
      mask-image: radial-gradient(ellipse at 52% 48%, #000 0 66%, transparent 84%);
    }
  }
</style>
