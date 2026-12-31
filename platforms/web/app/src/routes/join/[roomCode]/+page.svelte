<script lang="ts">
  import { onMount } from "svelte";
  import { Option } from "effect";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Clock3, Users } from "@lucide/svelte";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { roomAtom } from "@partyround/client-session";
  import Seo from "$lib/components/seo.svelte";
  import { PublicStage } from "$lib/components/layout";
  import { sessionCredentialsAtom, signedInAccount, localeHref } from "$lib/core";
  import {
    AuthHero,
    AuthHeroSwitch,
    GuestJoinForm,
    joinAvailability,
    RoomCodeForm,
  } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  // Derived: a retyped code navigates to this same page, which keeps its component.
  const roomCode = $derived(page.params.roomCode ?? "");
  const registry = getAtomRegistry();
  const readSession = useAtomAction(sessionCredentialsAtom);
  // The guest form waits until the browser is known to hold no account.
  let guestOnly = $state(false);
  // The code is checked before the seat form shows, so a wrong or finished one says so.
  const roomResult = $derived(fromAtom(roomAtom(roomCode)));
  const view = $derived(guestOnly ? joinAvailability(roomResult.current) : "checking");

  // A signed-in player takes their seat under their own account and name, not as a guest.
  onMount(async () => {
    const account = await signedInAccount(() => readSession.trigger(undefined), registry);
    if (Option.isSome(account)) {
      await goto(`/app/room/${encodeURIComponent(roomCode)}`, { replaceState: true });
      return;
    }
    guestOnly = true;
  });
</script>

<Seo
  title={m.auth_guest_join_seo_title({ roomCode })}
  description={m.auth_guest_join_seo_description()}
  path={`/join/${roomCode}`}
  noindex
/>

<!-- Blank while the session and the code are checked, as before any guest form. -->
{#if view === "missing" || view === "ended"}
<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_guest_join_kicker()}
    title={view === "missing"
      ? m.auth_guest_join_missing_title()
      : m.auth_guest_join_ended_title()}
    subtitle={view === "missing"
      ? m.auth_guest_join_missing_subtitle({ roomCode })
      : m.auth_guest_join_ended_subtitle({ roomCode })}
    sceneSrc="/images/props/lobby-invite-stage.png"
  >
    {#snippet panel()}
      {#key roomCode}
        <RoomCodeForm />
      {/key}
    {/snippet}
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_guest_join_host_prompt()}
        <a href={localeHref("/signup")}>{m.auth_guest_join_host_cta()}</a>
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
{:else if view === "open"}
<PublicStage variant="auth">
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
          <strong class="join-meta__value join-meta__value--code">{roomCode}</strong>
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
    {#snippet footer()}
      <AuthHeroSwitch>
        {m.auth_guest_join_signup_prompt()}
        <a href={localeHref("/signup")}>{m.auth_guest_join_signup_cta()}</a
        >{m.auth_guest_join_signup_suffix()}
      </AuthHeroSwitch>
    {/snippet}
  </AuthHero>
</PublicStage>
{/if}

<style>
  .join-meta {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-bottom: var(--space-5);
    overflow: hidden;
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  /* Text keeps the box's corner radius from its side. */
  .join-meta > div {
    padding: var(--space-3) var(--card-nested-radius);
  }

  .join-meta__label {
    display: flex;
    align-items: center;
    gap: var(--space-1_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  :global(.join-meta__icon) {
    width: 0.875rem;
    height: 0.875rem;
  }

  .join-meta__value {
    display: block;
    margin-top: var(--space-1);
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
  }

  .join-meta__value--code {
    font-family: var(--font-mono);
    letter-spacing: 0.04em;
  }
</style>
