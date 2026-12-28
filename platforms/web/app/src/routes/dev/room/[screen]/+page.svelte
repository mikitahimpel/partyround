<script lang="ts">
  import { page } from "$app/state";
  import { PreviewBody, previewScreenById } from "$lib/modules/dev-preview";
  import { RoomFrame } from "$lib/modules/room";

  const screen = $derived(previewScreenById(page.params.screen ?? ""));

  const MARKS = { "Who Am I": "who-am-i", Quiz: "quiz", Signal: "signal" } as const;

  const SIGNAL_LABELS = {
    live: "Live",
    syncing: "Syncing",
    reconnecting: "Reconnecting",
    offline: "Offline",
  } as const;
</script>

<svelte:head>
  <title>{screen?.title ?? "Unknown preview"}</title>
</svelte:head>

<div class="preview-shell">
  {#if screen}
    <RoomFrame
      name="Friday night"
      mark={MARKS[screen.mode]}
      meta={[screen.mode, "Up to 8 players"]}
      signal={screen.signal}
      signalLabel={SIGNAL_LABELS[screen.signal]}
      backHref="/dev/room"
      backLabel="All previews"
      statusLabel="Room status"
    >
      <PreviewBody body={screen.body} />
    </RoomFrame>
  {:else}
    <p>No preview named “{page.params.screen}”. <a href="/dev/room">See all previews</a>.</p>
  {/if}
</div>

<style>
  .preview-shell {
    --app-shell-gutter: clamp(1rem, 4vw, 2rem);
    --app-shell-max-width: 72rem;
    min-height: 100dvh;
    background: var(--color-background);
    color: var(--color-foreground);
  }
</style>
