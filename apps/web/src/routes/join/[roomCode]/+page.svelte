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

<main class="public-stage px-4 pb-6">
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

    <div class="public-panel public-form-panel join-panel order-1 p-5 sm:p-7 lg:order-2">
      <div class="mb-7 space-y-4">
        <div class="flex items-start justify-between gap-4">
          <span class="public-kicker">{m.auth_guest_join_kicker()}</span>
          <div class="mini-lobby-status" aria-hidden="true">
            <span></span>
            <strong>{m.auth_guest_join_status_live()}</strong>
          </div>
        </div>
        <div class="space-y-3">
          <h1 class="font-clash text-4xl font-semibold leading-none tracking-normal text-neutral-950">
            {m.auth_guest_join_title()}
          </h1>
          <p class="text-sm leading-6 text-neutral-500">
            {m.auth_guest_join_subtitle()}
          </p>
        </div>
      </div>

      <div class="room-meta-grid mb-5 grid grid-cols-2 overflow-hidden">
        <div>
          <span class="flex items-center gap-1.5 text-xs font-semibold uppercase text-neutral-400">
            <Users class="size-3.5" />
            {m.auth_guest_join_room_label()}
          </span>
          <strong class="mt-1 block font-clash text-lg font-semibold text-neutral-950">{roomCode}</strong>
        </div>
        <div>
          <span class="flex items-center gap-1.5 text-xs font-semibold uppercase text-neutral-400">
            <Clock3 class="size-3.5" />
            {m.auth_guest_join_starts_label()}
          </span>
          <strong class="mt-1 block font-clash text-lg font-semibold text-neutral-950">{m.auth_guest_join_starts_value()}</strong>
        </div>
      </div>

      <GuestJoinForm {roomCode} />

      <p class="mt-5 text-center text-sm text-neutral-500">
        {m.auth_guest_join_signup_prompt()} <a href="/signup" class="font-semibold text-neutral-950 underline-offset-4 hover:underline">{m.auth_guest_join_signup_cta()}</a>
        {m.auth_guest_join_signup_suffix()}
      </p>
    </div>
  </section>
</main>
