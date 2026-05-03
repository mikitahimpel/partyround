<script lang="ts">
  import { goto } from "$app/navigation";
  import { getSessionStore } from "$lib/core";
  import Header from "$lib/components/header.svelte";

  let { children } = $props();

  const sessionStore = getSessionStore();
  const userId = sessionStore.getUserId();

  if (!userId) {
    goto("/login");
  }
</script>

{#if sessionStore.getUserId()}
  <div class="app-shell grid min-h-svh grid-rows-[auto_1fr]">
    <Header />
    <main class="app-main overflow-y-auto">
      {@render children()}
    </main>
  </div>
{/if}
