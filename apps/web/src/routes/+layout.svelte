<script lang="ts">
  import "../app.css";
  import { page } from "$app/state";
  import { startClientSession } from "$lib/core";
  import { Toaster } from "@partyround/ui/toast";
  import {
    CommandPalette,
    createPaletteController,
    setPaletteController,
  } from "$lib/modules/command-palette";
  import { createThemeStore, decodePreference, setThemeStore } from "$lib/modules/theme";
  import { deLocalizeHref } from "$lib/paraglide/runtime";

  let { children, data } = $props();

  // The cookie is read once on the server; the store owns the preference afterwards.
  // svelte-ignore state_referenced_locally
  const themeStore = createThemeStore(decodePreference(data.themePreference));

  startClientSession();
  setPaletteController(createPaletteController());
  setThemeStore(themeStore);

  $effect(() => {
    themeStore.apply(deLocalizeHref(page.url.pathname));
  });
</script>

{@render children()}
<Toaster position="top-right" />
<CommandPalette />
