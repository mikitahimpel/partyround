<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { Option } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { credentialsAtom, credentialsLapseAtom } from "@partyround/client-session";
  import {
    clearCredentials,
    currentCredentials,
    forgetGuest,
    isGuest,
    isGuestToken,
    isGuestTokenStale,
    localeHref,
    sessionCredentialsAtom,
    signedInAccount,
  } from "$lib/core";
  import Header from "$lib/components/header.svelte";
  import { buildAuthPageHref, buildSessionEndedHref } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  let userId = $state<string | null>(null);
  const isGuestRoomPath = $derived(
    page.url.pathname.startsWith("/app/room/") && page.url.pathname !== "/app/room/create",
  );
  // A guest who scans a TV's link code is told why it needs an account, not sent away.
  const isLinkTvPath = $derived(page.url.pathname === "/app/link-tv");
  const credentials = fromAtom(credentialsAtom);
  // Guests have rooms to play in, nothing else under /app.
  const guestOutsideRoom = $derived(
    isGuest(credentials.current) && !isGuestRoomPath && !isLinkTvPath,
  );
  const canRenderApp = $derived(!guestOutsideRoom && (Boolean(userId) || isGuestRoomPath));
  const readSession = useAtomAction(sessionCredentialsAtom);

  // The API refused both the stored token and the cookie: the account is signed out here, and the
  // lapse is taken so the next sign-in starts clean.
  const registry = getAtomRegistry();
  const lapse = fromAtom(credentialsLapseAtom);
  $effect(() => {
    if (!Option.exists(lapse.current, (current) => current._tag === "SessionEnded")) return;
    registry.set(credentialsLapseAtom, Option.none());
    clearCredentials(registry);
    userId = null;
    const back = `${page.url.pathname}${page.url.search}${page.url.hash}`;
    goto(localeHref(buildSessionEndedHref(back)), { replaceState: true });
  });

  // A link inside the app does not mount this layout again, so the guest rule is kept on every
  // page a guest reaches (a results screen's way out, the browser's back), not only on arrival.
  $effect(() => {
    if (userId !== null && guestOutsideRoom) goto(localeHref("/"), { replaceState: true });
  });

  onMount(async () => {
    // An expired guest token would only earn 401s; drop it so the guest can rejoin by name.
    const token = Option.getOrNull(currentCredentials())?.token ?? null;
    if (isGuestToken(token) && isGuestTokenStale(token)) forgetGuest();

    const credentials = currentCredentials();
    if (isGuest(credentials) && (isGuestRoomPath || isLinkTvPath)) {
      userId = Option.getOrNull(credentials)?.userId ?? null;
      return;
    }

    // A browser still signed in keeps its account, even where storage lost it or held a guest.
    const account = await signedInAccount(() => readSession.trigger(undefined));
    if (Option.isSome(account)) {
      userId = account.value.userId;
      return;
    }

    if (isGuest(credentials)) {
      // Guests have rooms to play in, nothing else under /app.
      goto(localeHref("/"), { replaceState: true });
      return;
    }

    if (isGuestRoomPath) {
      const roomCode = page.params.roomCode;
      goto(roomCode ? `/join/${roomCode}` : localeHref("/login"), { replaceState: true });
      return;
    }

    const back = `${page.url.pathname}${page.url.search}${page.url.hash}`;
    goto(localeHref(buildAuthPageHref("/login", back)), {
      replaceState: true,
    });
  });
</script>

<Seo
  title={m.room_app_seo_title()}
  description={m.room_app_seo_description()}
  path="/app/dashboard"
  noindex
/>

{#if canRenderApp}
  <div class="app-shell">
    <Header />
    <main class="app-main">
      {@render children()}
    </main>
  </div>
{/if}

<style>
  /* The header and the pages share the --page-* column, on every page. */
  .app-shell {
    /* The fixed header's height: the page starts below it, and the room's own header docks
       right under it. The header is out of the flow, so the page is the grid's one row. */
    --app-header-height: calc(var(--space-14) + var(--safe-top));
    display: grid;
    min-height: 100svh;
    grid-template-rows: minmax(0, 1fr);
    padding-top: var(--app-header-height);
    background: var(--color-background);
    color: var(--color-foreground);
  }

  .app-main {
    min-width: 0;
  }

  /* A phone's room hides the app's bar (header.svelte), so the page keeps no room for it; the
     room's own fixed bar takes the top instead. */
  @media (max-width: 639px) {
    .app-shell:has(:global(.room-page)) {
      padding-top: 0;
    }
  }
</style>
