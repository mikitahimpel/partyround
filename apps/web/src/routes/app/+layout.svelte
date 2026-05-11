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
  <div class="app-shell grid min-h-svh grid-rows-[auto_1fr]">
    <Header />
    <main class="app-main overflow-y-auto">
      {@render children()}
    </main>
  </div>
{/if}
