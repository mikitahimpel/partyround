<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Seo from "$lib/components/seo.svelte";
  import { getSessionStore } from "$lib/core";
  import Header from "$lib/components/header.svelte";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  const sessionStore = getSessionStore();
  let userId = $state<string | null>(null);
  const isGuestRoomPath = $derived(
    page.url.pathname.startsWith("/app/room/") && page.url.pathname !== "/app/room/create",
  );
  const canRenderApp = $derived(Boolean(userId) || isGuestRoomPath);

  onMount(() => {
    userId = sessionStore.getUserId();
    if (userId) return;

    if (isGuestRoomPath) {
      const roomCode = page.params.roomCode;
      goto(roomCode ? `/join/${roomCode}` : "/login", { replaceState: true });
      return;
    }

    goto("/login");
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
  .app-shell {
    display: grid;
    min-height: 100svh;
    grid-template-rows: auto 1fr;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    color: #101014;
    background:
      radial-gradient(circle at 14% 12%, rgba(255, 106, 61, 0.1), transparent 18rem),
      radial-gradient(circle at 82% 18%, rgba(35, 183, 210, 0.13), transparent 22rem),
      radial-gradient(circle at 70% 88%, rgba(245, 215, 92, 0.08), transparent 19rem),
      linear-gradient(145deg, #fbfaf6 0%, #eff1ec 52%, #e7eef0 100%);
  }

  .app-shell::before {
    position: absolute;
    inset: 0;
    z-index: -2;
    pointer-events: none;
    content: "";
    background-image:
      radial-gradient(circle at center, rgba(16, 16, 20, 0.08) 1px, transparent 1.5px),
      linear-gradient(rgba(16, 16, 20, 0.026) 1px, transparent 1px);
    background-size:
      28px 28px,
      100% 58px;
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.72), transparent 86%);
  }

  .app-shell::after {
    position: absolute;
    right: -14rem;
    bottom: -22rem;
    z-index: -1;
    width: min(62rem, 82vw);
    height: min(62rem, 82vw);
    pointer-events: none;
    content: "";
    background:
      linear-gradient(135deg, rgba(16, 16, 20, 0.07), rgba(16, 16, 20, 0)),
      radial-gradient(circle, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0));
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .app-shell:has(:global(.room-page)) {
    background:
      radial-gradient(circle at 16% 10%, rgba(35, 183, 210, 0.08), transparent 18rem),
      linear-gradient(145deg, #f7f8fa 0%, #eef2f4 55%, #f7f1e9 100%);
  }

  .app-shell:has(:global(.room-page))::after {
    display: none;
  }

  .app-main {
    overflow-y: auto;
    position: relative;
    z-index: 1;
  }
</style>
