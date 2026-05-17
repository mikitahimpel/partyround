<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import {
    BrandLockup,
    DisplayCopy,
    PublicKicker,
    PublicNav,
    PublicPanel,
    PublicStage,
  } from "$lib/components/layout";
  import { LoginForm } from "$lib/modules/auth";
  import { SceneCard, LiveRoomChip } from "$lib/modules/landing";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";
</script>

<Seo
  title={m.auth_login_seo_title()}
  description={m.auth_login_seo_description()}
  path="/login"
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
      <PublicKicker variant="cyan">LIVE NOW</PublicKicker>
      <h1 class="auth-display-title">Enter the lobby.</h1>
      <DisplayCopy>{m.auth_login_subtitle()}</DisplayCopy>

      <PublicPanel class="auth-hero__panel">
        <LoginForm />
      </PublicPanel>

      <p class="auth-hero__switch">
        New to PartyRound?
        <a href="/signup">Claim a host pass</a>
      </p>
    </div>

    <div class="auth-hero__art auth-hero__art--desktop">
      <SceneCard src="/images/props/lobby-invite-stage.png" class="auth-hero__scene">
        <LiveRoomChip status="live" round="ROUND 02" code="DEMO42" playerCount={4} />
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

    :global(.auth-hero__panel .auth-panel) {
      gap: 0.85rem;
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

  :global(.auth-hero__panel .auth-panel) {
    gap: 1.15rem;
  }

  :global(.auth-hero__panel .auth-panel__head) {
    display: none;
  }

  :global(.auth-hero__panel .auth-panel__meta) {
    display: none;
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
</style>
