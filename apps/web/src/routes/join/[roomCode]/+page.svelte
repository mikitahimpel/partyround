<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft, Clock3, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { GuestJoinForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";

  const roomCode = page.params.roomCode ?? "";
</script>

<Seo
  title={m.auth_guest_join_seo_title({ roomCode })}
  description={m.auth_guest_join_seo_description()}
  path={`/join/${roomCode}`}
  noindex
/>

<main class="public-stage join-page">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </nav>

  <section class="join-layout">
    <div class="collage-board collage-board--scene-card join-stage join-stage--art" aria-hidden="true">
      <div class="collage-halo"></div>
      <img
        class="collage-room collage-room--scene collage-room--lobby"
        src="/images/props/lobby-invite-stage.png"
        alt=""
      />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> {m.auth_guest_join_lobby_status_open()}</span>
          <span>{m.auth_guest_join_lobby_round()}</span>
        </div>
        <strong>{roomCode}</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{m.auth_guest_join_lobby_joined({ count: 4 })}</em>
        </div>
      </div>
    </div>

    <div class="public-panel public-form-panel join-panel">
      <div class="join-panel__intro">
        <div class="join-panel__intro-head">
          <span class="public-kicker">{m.auth_guest_join_kicker()}</span>
          <div class="mini-lobby-status" aria-hidden="true">
            <span></span>
            <strong>{m.auth_guest_join_status_live()}</strong>
          </div>
        </div>
        <div class="join-panel__heading">
          <h1 class="join-panel__title font-clash">
            {m.auth_guest_join_title()}
          </h1>
          <p class="join-panel__subtitle">
            {m.auth_guest_join_subtitle()}
          </p>
        </div>
      </div>

      <div class="room-meta-grid join-meta">
        <div>
          <span class="join-meta__label">
            <Users class="join-meta__icon" />
            {m.auth_guest_join_room_label()}
          </span>
          <strong class="join-meta__value">{roomCode}</strong>
        </div>
        <div>
          <span class="join-meta__label">
            <Clock3 class="join-meta__icon" />
            {m.auth_guest_join_starts_label()}
          </span>
          <strong class="join-meta__value">{m.auth_guest_join_starts_value()}</strong>
        </div>
      </div>

      <GuestJoinForm {roomCode} />

      <p class="join-panel__signup">
        {m.auth_guest_join_signup_prompt()}
        <a href="/signup" class="join-panel__signup-link">{m.auth_guest_join_signup_cta()}</a>
        {m.auth_guest_join_signup_suffix()}
      </p>
    </div>
  </section>
</main>

<style>
  .join-page {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
    padding-bottom: var(--space-6);
  }
  .join-layout {
    position: relative;
    z-index: 10;
    margin-left: auto;
    margin-right: auto;
    display: grid;
    max-width: 72rem;
    align-items: center;
    gap: var(--space-10);
    padding: var(--space-8) var(--space-2);
  }
  .join-stage--art {
    order: 2;
  }
  .join-stage--art :global(.collage-halo) {
    display: none;
  }
  .join-stage--art :global(.collage-room) {
    inset: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 56%;
    opacity: 1;
    filter: brightness(0.98) saturate(1.04) contrast(1.02);
    mask-image: none;
  }
  .join-panel {
    order: 1;
    padding: var(--space-5);
  }
  @media (min-width: 640px) {
    .join-panel {
      padding: var(--space-7);
    }
  }
  @media (min-width: 1024px) {
    .join-layout {
      grid-template-columns: 0.75fr 1fr;
      min-height: calc(100dvh - 7rem);
    }
    .join-stage--art {
      order: 1;
      align-self: stretch;
    }
    .join-panel {
      order: 2;
    }
  }

  .join-panel__intro {
    margin-bottom: var(--space-7);
  }
  .join-panel__intro > * + * {
    margin-top: var(--space-4);
  }
  .join-panel__intro-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-4);
  }
  .join-panel__heading > * + * {
    margin-top: var(--space-3);
  }
  .join-panel__title {
    font-size: var(--text-4xl);
    font-weight: var(--font-semibold);
    line-height: 1;
    letter-spacing: normal;
    color: #0a0a0a;
  }
  .join-panel__subtitle {
    font-size: var(--text-sm);
    line-height: var(--leading-base);
    color: #737373;
  }
  .join-meta {
    margin-bottom: var(--space-5);
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    overflow: hidden;
  }
  .join-meta__label {
    display: flex;
    align-items: center;
    gap: var(--space-1_5);
    font-size: var(--text-xs);
    font-weight: var(--font-semibold);
    text-transform: uppercase;
    color: #a3a3a3;
  }
  :global(.join-meta__icon) {
    width: 0.875rem;
    height: 0.875rem;
  }
  .join-meta__value {
    margin-top: var(--space-1);
    display: block;
    font-size: var(--text-lg);
    font-weight: var(--font-semibold);
    color: #0a0a0a;
  }
  .join-panel__signup {
    margin-top: var(--space-5);
    text-align: center;
    font-size: var(--text-sm);
    color: #737373;
  }
  .join-panel__signup-link {
    font-weight: var(--font-semibold);
    color: #0a0a0a;
    text-underline-offset: 4px;
  }
  .join-panel__signup-link:hover {
    text-decoration: underline;
  }

  .room-meta-grid {
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.48)),
      rgba(255, 255, 255, 0.58);
  }

  .room-meta-grid > div {
    padding: 0.82rem;
  }

  .room-meta-grid > div + div {
    border-left: 1px solid rgba(16, 16, 20, 0.1);
  }

  .mini-lobby-status {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 2rem;
    padding: 0.34rem 0.58rem;
    color: rgba(255, 255, 255, 0.7);
    background: #101014;
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: 0.5rem;
    box-shadow: 0 14px 32px rgba(16, 16, 20, 0.16);
  }

  .mini-lobby-status span {
    width: 0.5rem;
    height: 0.5rem;
    background: #ff6a3d;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.16);
  }

  .mini-lobby-status strong {
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.68rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }
</style>
