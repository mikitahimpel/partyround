<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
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

<main class="public-stage public-stage--landing auth-stage">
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

  <section class="auth-hero">
    <div class="auth-hero__copy">
      <span class="public-kicker public-kicker--cyan">LIVE NOW</span>
      <h1 class="auth-display-title">Enter the lobby.</h1>
      <p class="display-copy">{m.auth_login_subtitle()}</p>

      <div class="auth-hero__panel public-panel">
        <LoginForm />
      </div>

      <p class="auth-hero__switch">
        <span>New to PartyRound?</span>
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
</main>

<style>
  :global(.auth-stage)::after,
  :global(.auth-stage)::before {
    display: none;
  }

  .auth-stage {
    padding-bottom: clamp(2rem, 5vw, 4rem);
  }

  @media (max-width: 640px) {
    .auth-stage {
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

    .auth-hero__panel {
      padding: 1rem 1.1rem;
    }

    .auth-hero__panel :global(.auth-panel) {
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

  .auth-hero__panel {
    width: 100%;
    max-width: 30rem;
    padding: clamp(1.25rem, 2.5vw, 1.85rem);
  }

  .auth-hero__panel :global(.auth-panel) {
    gap: 1.15rem;
  }

  .auth-hero__panel :global(.auth-panel__head) {
    display: none;
  }

  .auth-hero__panel :global(.auth-panel__meta) {
    display: none;
  }

  .auth-hero__switch {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0;
    font-size: 0.875rem;
    color: rgba(16, 16, 20, 0.6);
  }

  .auth-hero__switch a {
    color: #101014;
    font-weight: 600;
    text-decoration: none;
    text-underline-offset: 4px;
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
