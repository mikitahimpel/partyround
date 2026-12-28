<script lang="ts">
  import type { Snippet } from "svelte";
  import { getPaletteController } from "./palette-controller.svelte";
  import { PaletteEvent } from "./palette-machine";

  type Props = {
    class?: string;
    children: Snippet;
  };

  let { class: className = "", children }: Props = $props();

  const controller = getPaletteController();

  function startJoining() {
    controller.dispatch(PaletteEvent.Opened());
    controller.dispatch(PaletteEvent.JoinRequested());
  }
</script>

<button type="button" class={className} aria-haspopup="dialog" onclick={startJoining}>
  {@render children()}
</button>
