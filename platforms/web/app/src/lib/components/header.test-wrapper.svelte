<script lang="ts">
  import { createPaletteController, setPaletteController } from "$lib/modules/command-palette";
  import Header from "./header.svelte";

  setPaletteController(createPaletteController());
</script>

<Header />
