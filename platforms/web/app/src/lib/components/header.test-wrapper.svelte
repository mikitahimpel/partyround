<script lang="ts">
  import type { AtomRegistry } from "effect/reactivity";
  import { setAtomRegistry } from "@partyround/atom-svelte";
  import { createPaletteController, setPaletteController } from "$lib/modules/command-palette";
  import Header from "./header.svelte";

  let { registry }: { registry?: AtomRegistry.AtomRegistry } = $props();

  setPaletteController(createPaletteController());
  // svelte-ignore state_referenced_locally
  if (registry) setAtomRegistry(registry);
</script>

<Header />
