<script lang="ts">
  import { ArrowRight, LayoutDashboard, Sparkles } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
</script>

<svelte:head>
  <title>Party Games</title>
</svelte:head>

<main class="public-stage public-stage--landing px-4 pb-6">
  <nav class="public-nav">
    <a href="/" class="brand-lockup">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>Party Games</span>
    </a>
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" href="/login">Sign in</Button>
      <Button variant="ghost" size="sm" href="/app/dashboard" aria-label="Rooms">
        <LayoutDashboard />
        <span class="hidden sm:inline">Rooms</span>
      </Button>
    </div>
  </nav>

  <section class="landing-hero">
    <div class="flex flex-col items-start gap-7">
      <span class="public-kicker">Lobby live</span>
      <div class="space-y-5">
        <h1 class="display-title">The next round starts here.</h1>
        <p class="display-copy">
          Choose a name, reveal the prompt, and keep the room moving.
        </p>
      </div>

      <div class="landing-actions">
        <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button href="/join/DEMO42" size="lg" class="landing-primary-button w-full sm:w-auto">
            <span>Enter room</span>
            <span class="landing-button-code">DEMO42</span>
            <ArrowRight />
          </Button>
          <Button href="/login" size="lg" variant="outline" class="landing-secondary-button w-full sm:w-auto">
            <Sparkles />
            Create lobby
          </Button>
        </div>
      </div>
    </div>

    <div class="collage-board" aria-hidden="true">
      <div class="collage-halo"></div>
      <img class="collage-room" src="/images/props/game-room-hero.png" alt="" />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Open</span>
          <span>Round 01</span>
        </div>
        <strong>DEMO42</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 joined</em>
        </div>
      </div>
    </div>
  </section>
</main>
