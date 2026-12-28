<script lang="ts">
  import { createThemeStore, setThemeStore, ThemePreference } from "$lib/modules/theme";
  import CommandPalette from "./command-palette.svelte";
  import PaletteTrigger from "./palette-trigger.svelte";
  import { createPaletteController, setPaletteController } from "./palette-controller.svelte";

  setPaletteController(createPaletteController());
  setThemeStore(createThemeStore(ThemePreference.System()));
</script>

<PaletteTrigger />
<CommandPalette />
