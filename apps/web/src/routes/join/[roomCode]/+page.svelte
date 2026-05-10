<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft, Clock3, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { GuestJoinForm } from "$lib/modules/auth";
  import { Button } from "$lib/ui/components/button";

  const roomCode = page.params.roomCode ?? "";
</script>

<Seo
  title={`Join Room ${roomCode} | PartyRound`}
  description="Join a private PartyRound room with a code from your host."
  path={`/join/${roomCode}`}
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

  <section class="join-layout relative z-10 mx-auto grid min-h-[calc(100dvh-7rem)] max-w-6xl items-center gap-10 px-2 py-8 lg:grid-cols-[1fr_0.82fr]">
    <div class="collage-board join-stage order-2 lg:order-1" aria-hidden="true">
      <div class="collage-halo"></div>
      <img
        class="collage-room collage-room--scene collage-room--lobby"
        src="/images/props/lobby-invite-stage.png"
        alt=""
      />
      <div class="landing-room-card">
        <div class="landing-room-card__meta">
          <span><i></i> Open</span>
          <span>Round 01</span>
        </div>
        <strong>{roomCode}</strong>
        <div class="landing-room-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>4 joined</em>
        </div>
      </div>
    </div>

    <div class="public-panel public-form-panel join-panel order-1 p-5 sm:p-7 lg:order-2">
      <div class="mb-7 space-y-4">
        <div class="flex items-start justify-between gap-4">
          <span class="public-kicker">Guest seat</span>
          <div class="mini-lobby-status" aria-hidden="true">
            <span></span>
            <strong>Live</strong>
          </div>
        </div>
        <div class="space-y-3">
          <h1 class="font-clash text-4xl font-semibold leading-none tracking-normal text-neutral-950">
            Join the room
          </h1>
          <p class="text-sm leading-6 text-neutral-500">
            Your friends are already inside. Pick a name, take a seat, and the
            host will pull you into the next round.
          </p>
        </div>
      </div>

      <div class="room-meta-grid mb-5 grid grid-cols-2 overflow-hidden">
        <div>
          <span class="flex items-center gap-1.5 text-xs font-semibold uppercase text-neutral-400">
            <Users class="size-3.5" />
            Room
          </span>
          <strong class="mt-1 block font-clash text-lg font-semibold text-neutral-950">{roomCode}</strong>
        </div>
        <div>
          <span class="flex items-center gap-1.5 text-xs font-semibold uppercase text-neutral-400">
            <Clock3 class="size-3.5" />
            Starts
          </span>
          <strong class="mt-1 block font-clash text-lg font-semibold text-neutral-950">Next</strong>
        </div>
      </div>

      <GuestJoinForm {roomCode} />

      <p class="mt-5 text-center text-sm text-neutral-500">
        No account needed. <a href="/signup" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">Create one</a>
        to save your history.
      </p>
    </div>
  </section>
</main>
