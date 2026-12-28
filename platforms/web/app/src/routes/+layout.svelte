<script lang="ts">
  import "../app.css";
  import { setCapabilities, startClientSession } from "$lib/core";
  import { Toaster } from "@partyround/ui/toast";
  import {
    CommandPalette,
    createPaletteController,
    setPaletteController,
  } from "$lib/modules/command-palette";
  import { createThemeStore, decodePreference, setThemeStore } from "$lib/modules/theme";

  let { children, data } = $props();

  // The cookie is read once on the server; the store owns the preference afterwards.
  // svelte-ignore state_referenced_locally
  const themeStore = createThemeStore(decodePreference(data.themePreference));

  startClientSession();
  $effect.pre(() => {
    setCapabilities({ imageGeneration: data.imageGeneration });
  });
  setPaletteController(createPaletteController());
  setThemeStore(themeStore);
</script>

{@render children()}
<Toaster position="top-right" />
<CommandPalette />
