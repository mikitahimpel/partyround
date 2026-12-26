<script lang="ts">
  import "../app.css";
  import { QueryClientProvider, QueryClient } from "@tanstack/svelte-query";
  import { page } from "$app/state";
  import { setApiClient, createApiClient, setSessionStore, createSessionStore } from "$lib/core";
  import { Toaster } from "@partyround/ui/toast";
  import {
    CommandPalette,
    createPaletteController,
    setPaletteController,
  } from "$lib/modules/command-palette";
  import { createThemeStore, decodePreference, setThemeStore } from "$lib/modules/theme";
  import { deLocalizeHref } from "$lib/paraglide/runtime";

  let { children, data } = $props();

  const sessionStore = createSessionStore();
  const queryClient = new QueryClient();
  // The cookie is read once on the server; the store owns the preference afterwards.
  // svelte-ignore state_referenced_locally
  const themeStore = createThemeStore(decodePreference(data.themePreference));

  setSessionStore(sessionStore);
  setApiClient(createApiClient("/api"));
  setPaletteController(createPaletteController());
  setThemeStore(themeStore);

  $effect(() => {
    themeStore.apply(deLocalizeHref(page.url.pathname));
  });
</script>

<QueryClientProvider client={queryClient}>
  {@render children()}
</QueryClientProvider>
<Toaster position="top-right" />
<CommandPalette />
