<script lang="ts">
  import { ArrowLeft, Timer } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { LoginForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";
</script>

<Seo
  title="Host Sign In | PartyRound"
  description="Sign in to reopen saved rooms, prompts, and player seats for PartyRound."
  path="/login"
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
        <h1 class="display-title">Reopen the lobby.</h1>
        <p class="display-copy">
          Your saved rooms, prompts, and player seats are waiting for the next
          reveal.
        </p>
      </div>

      <div class="auth-stage-preview">
        <img class="auth-stage-preview__image--host" src="/images/props/host-pass-stage.png" alt="" />
        <div class="auth-stage-module">
          <div>
            <span><i></i> Saved lobby</span>
            <span>DEMO42</span>
          </div>
          <strong>Resume</strong>
          <p>
            <Timer class="size-3.5" />
            Next reveal 00:28
          </p>
        </div>
      </div>
    </div>

    <div class="auth-form-stack space-y-4">
      <div class="auth-stage-preview auth-stage-preview--compact lg:hidden">
        <img class="auth-stage-preview__image--host" src="/images/props/host-pass-stage.png" alt="" />
        <div class="auth-stage-module">
          <div>
            <span><i></i> Saved lobby</span>
            <span>00:28</span>
          </div>
          <strong>Resume</strong>
        </div>
      </div>

      <LoginForm />
    </div>
  </section>
</main>
