<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { Option } from "effect";
  import {
    currentCredentials,
    forgetGuest,
    isGuest,
    isGuestToken,
    isGuestTokenStale,
  } from "$lib/core";
  import Header from "$lib/components/header.svelte";
  import { buildAuthPageHref } from "$lib/modules/auth";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  let userId = $state<string | null>(null);
  const isGuestRoomPath = $derived(
    page.url.pathname.startsWith("/app/room/") && page.url.pathname !== "/app/room/create",
  );
  // A guest who scans a TV's link code is told why it needs an account, not sent away.
  const isLinkTvPath = $derived(page.url.pathname === "/app/link-tv");
  const canRenderApp = $derived(Boolean(userId) || isGuestRoomPath);

  onMount(() => {
    // An expired guest token would only earn 401s; drop it so the guest can rejoin by name.
    const token = Option.getOrNull(currentCredentials())?.token ?? null;
    if (isGuestToken(token) && isGuestTokenStale(token)) forgetGuest();

    const credentials = currentCredentials();
    if (isGuest(credentials) && !isGuestRoomPath && !isLinkTvPath) {
      // Guests have rooms to play in, nothing else under /app.
      goto("/", { replaceState: true });
      return;
    }

    userId = Option.getOrNull(credentials)?.userId ?? null;
    if (userId) return;

    if (isGuestRoomPath) {
      const roomCode = page.params.roomCode;
      goto(roomCode ? `/join/${roomCode}` : "/login", { replaceState: true });
      return;
    }

    goto(buildAuthPageHref("/login", `${page.url.pathname}${page.url.search}${page.url.hash}`), {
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
  /* Children read the column through these; the room and create pages narrow or widen it. */
  .app-shell {
    --app-shell-gutter: clamp(1rem, 4vw, 2rem);
    --app-shell-max-width: 72rem;
    display: grid;
    min-height: 100svh;
    grid-template-rows: auto 1fr;
    background: var(--color-background);
    color: var(--color-foreground);
  }

  .app-shell:has(:global(.create-page)) {
    --app-shell-max-width: 46rem;
  }

  .app-main {
    min-width: 0;
  }
</style>
