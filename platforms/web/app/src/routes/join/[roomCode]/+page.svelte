<script lang="ts">
  import { onMount } from "svelte";
  import { Option } from "effect";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Clock3, Users } from "@lucide/svelte";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { pairingCodeCheckAtom, roomAtom } from "@partyround/client-session";
  import { AsyncResult } from "effect/reactivity";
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
  // Who is joining, once the browser's session is read: a guest takes the seat form here, a
  // signed-in player goes to the room under their own account.
  let viewer = $state<"unknown" | "guest" | "member">("unknown");
  // The code is checked before anything shows, so a wrong, finished or TV's code says so.
  const roomResult = $derived(fromAtom(roomAtom(roomCode)));
  const roomMissing = $derived(AsyncResult.isFailure(roomResult.current));
  // Only a code that is no room's is asked about: it may be the TV's pairing code.
  const pairingResult = $derived(roomMissing ? fromAtom(pairingCodeCheckAtom(roomCode)) : null);
  const availability = $derived(
    joinAvailability(roomResult.current, pairingResult?.current ?? AsyncResult.initial()),
  );
  const view = $derived(viewer === "unknown" ? "checking" : availability);
  // A signed-in player is told about a wrong or TV's code here too; a room that exists opens
  // under their account.
  const redirectsMember = $derived(view === "open" || view === "ended");
  const showsSeatForm = $derived(viewer === "guest" && view === "open");
  const showsNoRoom = $derived(
    view === "missing" || view === "tv-code" || (viewer === "guest" && view === "ended"),
  );

  onMount(async () => {
    const account = await signedInAccount(() => readSession.trigger(undefined), registry);
    viewer = Option.isSome(account) ? "member" : "guest";
  });

  $effect(() => {
    if (viewer !== "member" || !redirectsMember) return;
    void goto(`/app/room/${encodeURIComponent(roomCode)}`, { replaceState: true });
  });

  const noRoomTitle = $derived(
    view === "tv-code"
      ? m.auth_guest_join_tv_code_title()
      : view === "missing"
        ? m.auth_guest_join_missing_title()
        : m.auth_guest_join_ended_title(),
  );
  const noRoomSubtitle = $derived(
    view === "tv-code"
      ? m.auth_guest_join_tv_code_subtitle()
      : view === "missing"
        ? m.auth_guest_join_missing_subtitle({ roomCode })
        : m.auth_guest_join_ended_subtitle({ roomCode }),
  );
</script>

<Seo
  title={m.auth_guest_join_seo_title({ roomCode })}
  description={m.auth_guest_join_seo_description()}
  path={`/join/${roomCode}`}
  noindex
/>

<!-- Blank while the session and the code are checked, as before any guest form. -->
{#if showsNoRoom}
<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_guest_join_kicker()}
    title={noRoomTitle}
    subtitle={noRoomSubtitle}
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
{:else if showsSeatForm}
<PublicStage variant="auth">
  <AuthHero
    kicker={m.auth_guest_join_kicker()}
    title={m.auth_guest_join_title()}
    subtitle={m.auth_guest_join_subtitle()}
    sceneSrc="/images/props/keypad-door.png"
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
