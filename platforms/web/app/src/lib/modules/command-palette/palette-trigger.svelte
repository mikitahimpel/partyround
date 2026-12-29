<script lang="ts">
  import Search from "@lucide/svelte/icons/search";
  import { Kbd } from "@partyround/ui/kbd";
  import * as m from "$lib/paraglide/messages";
  import { getPaletteController } from "./palette-controller.svelte";
  import { PaletteEvent } from "./palette-machine";

  type Props = {
    class?: string;
  };

  let { class: className = "" }: Props = $props();

  const controller = getPaletteController();

  function open() {
    controller.dispatch(PaletteEvent.Opened());
  }
</script>

<button
  type="button"
  class="palette-trigger {className}"
  aria-label={m.command_palette_trigger_label()}
  aria-haspopup="dialog"
  onclick={open}
>
  <Search aria-hidden="true" />
  <span class="palette-trigger__label">{m.command_palette_trigger()}</span>
  <Kbd keys={["mod", "k"]} class="palette-trigger__keys" />
</button>

<style>
  .palette-trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    height: var(--space-8);
    padding: 0 var(--space-1_5) 0 var(--space-2_5);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    letter-spacing: var(--text-callout--letter-spacing);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      color var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-out);
  }

  .palette-trigger :global(svg) {
    width: 0.875rem;
    height: 0.875rem;
  }

  .palette-trigger:active {
    transform: scale(0.97);
  }

  @media (hover: hover) and (pointer: fine) {
    .palette-trigger:hover {
      background: var(--color-fill-hover);
      color: var(--color-foreground);
    }
  }

  .palette-trigger__label {
    min-width: 7rem;
    text-align: left;
  }

  @media (pointer: coarse) {
    .palette-trigger {
      height: var(--control-height-md);
    }
  }

  @media (max-width: 767px) {
    .palette-trigger {
      aspect-ratio: 1;
      justify-content: center;
      padding: 0;
    }

    .palette-trigger__label,
    .palette-trigger :global(.palette-trigger__keys) {
      display: none;
    }
  }
</style>
