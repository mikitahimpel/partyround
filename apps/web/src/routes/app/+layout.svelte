<script lang="ts">
  import { goto } from "$app/navigation";
  import Seo from "$lib/components/seo.svelte";
  import { getSessionStore } from "$lib/core";
  import Header from "$lib/components/header.svelte";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const userId = sessionStore.getUserId();

  if (!userId) {
    goto("/login");
  }
</script>

<Seo
  title="Rooms | Party Games"
  description="Manage private Party Games rooms."
  path="/app/dashboard"
  noindex
/>

{#if sessionStore.getUserId()}
  <div class="app-shell grid min-h-svh grid-rows-[auto_1fr]">
    <Header />
    <main class="app-main overflow-y-auto">
      {@render children()}
    </main>
  </div>
{/if}
