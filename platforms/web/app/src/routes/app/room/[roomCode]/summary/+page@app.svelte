<script lang="ts">
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import Home from "@lucide/svelte/icons/house";
  import Share from "@lucide/svelte/icons/share";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { credentialsAtom, roomSessionsAtom, roomViewAtom } from "@partyround/client-session";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { isGuest, localeHref } from "$lib/core";
  import { Podium } from "$lib/modules/game/core";
  import { EveningScreen, eveningFactsOf, eveningSummaryOf, shareEvening } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  const registry = getAtomRegistry();
  const code = $derived(page.params.roomCode ?? "");
  const roomResult = $derived(fromAtom(roomViewAtom(code), registry));
  const sessionsResult = $derived(fromAtom(roomSessionsAtom(code), registry));
  const credentials = fromAtom(credentialsAtom);

  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const sessions = $derived(Option.getOrNull(AsyncResult.value(sessionsResult.current)));
  const summary = $derived(sessions ? eveningSummaryOf(sessions) : null);
  const facts = $derived(summary ? eveningFactsOf(summary, getLocale()) : null);
  const viewerId = $derived(Option.getOrNull(credentials.current)?.userId);
  const failed = $derived(AsyncResult.isFailure(sessionsResult.current));

  const homeHref = $derived(isGuest(credentials.current) ? localeHref("/") : "/app/dashboard");

  const subtitle = $derived.by(() => {
    if (facts === null) return undefined;
    const parts = [
      facts.date,
      m.room_evening_games({ count: facts.games }),
      facts.minutes === null ? null : m.room_evening_minutes({ count: facts.minutes }),
    ];
    return parts.filter((part) => part !== null).join(" · ");
  });

  function share() {
    void shareEvening(room?.name ?? m.room_evening_title(), page.url.href);
  }
</script>

<svelte:head>
  <title>{room ? `${m.room_evening_title()} · ${room.name}` : m.room_evening_title()}</title>
</svelte:head>

<AppPage>
  <AppPageHeader eyebrow={room?.name} title={m.room_evening_title()} {subtitle} />
  {#if summary}
    <EveningScreen {summary} {viewerId}>
      {#snippet podium()}<Podium places={summary.podium} />{/snippet}
    </EveningScreen>
    <ActionBar label={m.room_evening_title()}>
      {#snippet secondary()}
        <Button variant="secondary" onclick={share}>
          <Share aria-hidden="true" />{m.room_evening_share()}
        </Button>
      {/snippet}
      <Button href={homeHref}>
        <Home aria-hidden="true" />{m.room_evening_home()}
      </Button>
    </ActionBar>
  {:else if failed}
    <Alert>
      {m.room_evening_missing()}
      <Button variant="link" onclick={() => registry.refresh(roomSessionsAtom(code))}>
        {m.dashboard_rooms_retry()}
      </Button>
    </Alert>
  {:else}
    <DelayedLoading>
      <LoadingState>{m.room_evening_loading()}</LoadingState>
    </DelayedLoading>
  {/if}
</AppPage>
