<script lang="ts">
  import "../app.css";
  import { setCapabilities, startClientSession } from "$lib/core";
  import { updated } from "$app/state";
  import { Toaster, toast } from "@partyround/ui/toast";
  import * as m from "$lib/paraglide/messages";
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

  // Offer the new build once; the next navigation also picks it up on its own.
  let offeredUpdate = false;
  $effect(() => {
    if (!updated.current || offeredUpdate) return;
    offeredUpdate = true;
    toast(m.app_update_ready(), {
      duration: Number.POSITIVE_INFINITY,
      action: { label: m.app_update_reload(), onClick: () => location.reload() },
    });
  });
</script>

{@render children()}
<Toaster position="top-right" label={m.ui_notifications()} />
<CommandPalette />
