<script lang="ts">
  import { ArrowLeft, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { SignupForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";
</script>

<Seo
  title="Create Host Pass | PartyRound"
  description="Create a host profile to save rooms and invite friends into PartyRound rounds."
  path="/signup"
  noindex
/>

<main class="public-stage px-4 pb-6">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>PartyRound</span>
    </a>
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      Home
    </Button>
  </nav>

  <section class="auth-layout relative z-10 mx-auto grid min-h-[calc(100dvh-7rem)] max-w-6xl items-center gap-8 px-2 py-8 lg:grid-cols-[0.92fr_0.72fr]">
    <div class="auth-copy-panel hidden flex-col items-start gap-7 lg:flex">
      <span class="public-kicker">Host pass</span>
      <div class="space-y-4">
        <h1 class="display-title">Claim the host seat.</h1>
        <p class="display-copy">
          Create a profile, open a room, and invite friends into the first
          reveal.
        </p>
      </div>

      <div class="auth-stage-preview auth-stage-preview--warm">
        <img class="auth-stage-preview__image--host" src="/images/props/host-pass-stage.png" alt="" />
        <div class="auth-stage-module">
          <div>
            <span><i></i> New lobby</span>
            <span>Room 01</span>
          </div>
          <strong>Host seat</strong>
          <p>
            <Users class="size-3.5" />
            0 / 8 seats
          </p>
        </div>
      </div>
    </div>

    <div class="auth-form-stack space-y-4">
      <div class="auth-stage-preview auth-stage-preview--compact auth-stage-preview--warm lg:hidden">
        <img class="auth-stage-preview__image--host" src="/images/props/host-pass-stage.png" alt="" />
        <div class="auth-stage-module">
          <div>
            <span><i></i> New lobby</span>
            <span>0 / 8</span>
          </div>
          <strong>Host seat</strong>
        </div>
      </div>

      <SignupForm />
    </div>
  </section>
</main>
