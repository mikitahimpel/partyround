<script lang="ts">
  import {
    playPausePress,
    preferredControlId,
    pressOf,
    type HostControl,
    type HostRemote,
  } from "@partyround/client-display";
  import { stageColors } from "@partyround/display-model";
  import { useHostPress } from "../kit/host-press";
  import { moveFocus, type Direction } from "../kit/remote-focus";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { materialCss } from "../kit/material";

  // Keys a TV browser's remote sends besides the arrows and OK (Enter): Play/Pause, and Space
  // on a keyboard. Back and Escape belong to the browser's own dialogs, which cancel on them.
  const PLAY_PAUSE_KEYS = new Set([" ", "MediaPlayPause", "MediaPlay"]);
  const DIRECTIONS: Readonly<Record<string, Direction>> = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
  };

  let { remote }: { remote: HostRemote } = $props();

  const locale = getLocale();
  const press = useHostPress();
  let bar: HTMLDivElement | undefined = $state();

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const direction = DIRECTIONS[event.key];
    if (direction !== undefined) {
      event.preventDefault();
      moveFocus(direction);
      return;
    }
    if (!PLAY_PAUSE_KEYS.has(event.key)) return;
    event.preventDefault();
    const primary = playPausePress(remote.controls);
    if (primary !== null) press(primary);
  };

  const preferred = $derived(preferredControlId(remote.controls));
  const waiting = $derived(
    remote.controls.actions.find((control) => control.waiting !== null)?.waiting ??
      remote.controls.note,
  );

  // Focus stays where the host put it while the room updates around it (a timer, a player
  // answering); it is only placed when it rests on nothing the remote can reach.
  const focusIsOnRemote = () => {
    const current = document.activeElement;
    return current instanceof HTMLElement && current.isConnected && "remote" in current.dataset;
  };

  // Each moment starts with focus on its primary control, as the Apple TV does; with nothing
  // primary on the bar, on the board's first open cell.
  $effect(() => {
    const id = preferred;
    const hasPicks = remote.controls.picks.length > 0;
    if (focusIsOnRemote()) return;
    if (id !== null) {
      bar?.querySelector<HTMLButtonElement>(`[data-control="${id}"]`)?.focus();
      return;
    }
    if (hasPicks) {
      document.querySelector<HTMLButtonElement>("[data-remote]")?.focus();
    }
  });

  const isPrimary = (control: HostControl<unknown>) =>
    control.emphasis === "primary" && control.waiting === null;
</script>

<svelte:window onkeydown={onKeyDown} />

<div
  bind:this={bar}
  class="host-bar"
  role="toolbar"
  aria-label={m.display_host_controls()}
  style="--bar-pill: {stageColors.pillDark}; --bar-surface: {materialCss('surface')};
    --bar-face: {materialCss('face')};
    --bar-text: {stageColors.text}; --bar-muted: {stageColors.textMuted};
    --bar-primary: {stageColors.coral}; --bar-ink: {stageColors.ink}"
>
  {#each remote.controls.actions as control (control.id)}
    <button
      type="button"
      class={["control", { primary: isPrimary(control), waiting: control.waiting !== null }]}
      data-control={control.id}
      data-remote
      title={control.waiting?.[locale]}
      onclick={() => press(pressOf(control))}
    >
      {control.label[locale]}
    </button>
  {/each}
  {#if waiting !== null}
    <span class="note">{waiting[locale]}</span>
  {/if}
</div>

<style>
  .host-bar {
    display: flex;
    gap: 24px;
    align-items: center;
    min-height: 88px;
  }

  .control {
    height: 64px;
    padding: 0 34px;
    color: var(--bar-muted);
    font: 600 26px/1 -apple-system, BlinkMacSystemFont, "Inter Variable", system-ui, sans-serif;
    background: var(--bar-pill);
    border: 0;
    box-shadow: var(--bar-surface);
    border-radius: var(--pill-radius);
    cursor: pointer;
    transition: transform 160ms ease;
  }

  .primary {
    color: var(--bar-text);
    background: var(--bar-primary);
    box-shadow: var(--bar-face);
  }

  .waiting {
    opacity: 0.6;
  }

  .control:focus-visible,
  .control:focus {
    color: var(--bar-ink);
    background: var(--bar-text);
    box-shadow: var(--bar-face);
    outline: none;
    opacity: 1;
    transform: scale(1.08);
  }

  .note {
    color: var(--bar-muted);
    font: 500 24px/1.3 -apple-system, BlinkMacSystemFont, "Inter Variable", system-ui, sans-serif;
  }

  @media (prefers-reduced-motion: reduce) {
    .control {
      transition: none;
    }
  }
</style>
