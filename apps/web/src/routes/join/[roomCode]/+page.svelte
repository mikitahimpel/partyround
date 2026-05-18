<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft, Clock3, Users } from "@lucide/svelte";
  import Seo from "$lib/components/seo.svelte";
  import { BrandLockup, PublicNav, PublicStage } from "$lib/components/layout";
  import { AuthHero, AuthHeroSwitch, GuestJoinForm } from "$lib/modules/auth";
  import { LiveRoomChip } from "$lib/modules/landing";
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

<PublicStage variant="auth">
  <PublicNav>
    <BrandLockup />
    <Button variant="ghost" size="sm" href="/">
      <ArrowLeft />
      {m.auth_nav_home()}
    </Button>
  </PublicNav>

  <AuthHero
    kicker={m.auth_guest_join_kicker()}
    title={m.auth_guest_join_title()}
    subtitle={m.auth_guest_join_subtitle()}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      <div class="join-meta">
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
    {/snippet}
    {#snippet sceneChip()}
      <LiveRoomChip
        status="live"
        round={m.auth_guest_join_lobby_round()}
        code={roomCode}
        playerCount={4}
        joinedLabel={m.auth_guest_join_lobby_joined({ count: 4 })}
      />
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_guest_join_signup_prompt()}
        <a href="/signup">{m.auth_guest_join_signup_cta()}</a>
        {m.auth_guest_join_signup_suffix()}
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>

<style>
  .join-meta {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    overflow: hidden;
    margin-bottom: var(--space-4);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.48)),
      rgba(255, 255, 255, 0.58);
  }

  .join-meta > div {
    padding: 0.82rem;
  }

  .join-meta > div + div {
    border-left: 1px solid rgba(16, 16, 20, 0.1);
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
</style>
