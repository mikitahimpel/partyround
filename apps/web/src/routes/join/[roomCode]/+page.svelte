<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft, Clock3, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import {
    BrandLockup,
    DisplayCopy,
    PublicKicker,
    PublicNav,
    PublicPanel,
    PublicStage,
  } from "$lib/components/layout";
  import { GuestJoinForm } from "$lib/modules/auth";
  import { SceneCard, LiveRoomChip } from "$lib/modules/landing";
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

<PublicStage variant="landing" class="auth-stage">
  <PublicNav>
    <BrandLockup />
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </PublicNav>

  <section class="auth-hero">
    <div class="auth-hero__copy">
      <PublicKicker>{m.auth_guest_join_kicker()}</PublicKicker>
      <h1 class="auth-display-title">{m.auth_guest_join_title()}</h1>
      <DisplayCopy>{m.auth_guest_join_subtitle()}</DisplayCopy>

      <PublicPanel class="auth-hero__panel">
        <div class="join-meta room-meta-grid">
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
      </PublicPanel>

      <p class="auth-hero__switch">
        {m.auth_guest_join_signup_prompt()}
        <a href="/signup">{m.auth_guest_join_signup_cta()}</a>
        {m.auth_guest_join_signup_suffix()}
      </p>
    </div>

    <div class="auth-hero__art auth-hero__art--desktop">
      <SceneCard src="/images/props/lobby-invite-stage.png" class="auth-hero__scene">
        <LiveRoomChip
          status="live"
          round={m.auth_guest_join_lobby_round()}
          code={roomCode}
          playerCount={4}
          joinedLabel={m.auth_guest_join_lobby_joined({ count: 4 })}
        />
      </SceneCard>
    </div>

    <div class="auth-hero__art auth-hero__art--mobile">
      <SceneCard
        src="/images/props/lobby-invite-stage.png"
        class="auth-hero__scene"
        compact
      />
    </div>
  </section>
</PublicStage>

<style>
  :global(.public-stage.auth-stage::after),
  :global(.public-stage.auth-stage::before) {
    display: none;
  }

  :global(.auth-stage) {
    padding-bottom: clamp(2rem, 5vw, 4rem);
  }

  @media (max-width: 640px) {
    :global(.auth-stage) {
      min-height: 100dvh;
      padding-bottom: 1rem;
    }
  }

  .auth-hero {
    position: relative;
    z-index: 10;
    flex: 1;
    display: grid;
    align-content: center;
    align-items: center;
    width: min(100%, 78rem);
    margin-inline: auto;
    gap: clamp(2.5rem, 5vw, 5rem);
    padding: clamp(1.5rem, 4vw, 3rem) clamp(1.5rem, 5vw, 3rem) clamp(2rem, 5vw, 4rem);
  }

  @media (max-width: 640px) {
    .auth-hero {
      gap: 1rem;
      padding: 0.75rem 1.25rem 1rem;
    }
  }

  @media (min-width: 1024px) {
    .auth-hero {
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    }
  }

  .auth-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-5);
    min-width: 0;
  }

  @media (max-width: 640px) {
    .auth-hero__copy {
      gap: 0.65rem;
    }

    .auth-display-title {
      font-size: 2.1rem;
      line-height: 1;
    }

    .auth-hero__copy :global(.display-copy) {
      font-size: 0.95rem;
      line-height: 1.35;
    }

    :global(.auth-hero__panel) {
      padding: 1rem 1.1rem;
    }
  }

  .auth-display-title {
    margin: 0;
    max-width: 14ch;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.5rem, 5vw, 4rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    color: #08080a;
    text-wrap: balance;
  }

  :global(.auth-hero__panel) {
    width: 100%;
    max-width: 30rem;
    padding: clamp(1.25rem, 2.5vw, 1.85rem);
  }

  .auth-hero__switch {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.4;
    color: rgba(16, 16, 20, 0.6);
    text-wrap: pretty;
  }

  .auth-hero__switch a {
    color: #101014;
    font-weight: 600;
    text-decoration: none;
    text-underline-offset: 4px;
    white-space: nowrap;
  }

  .auth-hero__switch a:hover {
    text-decoration: underline;
  }

  .auth-hero__art--desktop {
    display: none;
  }

  @media (min-width: 1024px) {
    .auth-hero__art--desktop {
      display: block;
      width: 100%;
    }
  }

  .auth-hero__art--mobile {
    order: -1;
    width: 100%;
  }

  @media (max-width: 640px) {
    .auth-hero__art--mobile {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .auth-hero__art--mobile {
      display: none;
    }
  }

  :global(.auth-hero__scene) {
    width: 100%;
    justify-self: stretch;
  }

  .join-meta {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    overflow: hidden;
    margin-bottom: var(--space-4);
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
</style>
