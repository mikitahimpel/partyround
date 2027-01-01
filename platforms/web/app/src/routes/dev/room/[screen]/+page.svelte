<script lang="ts">
  import { page } from "$app/state";
  import { providePlayerSeats } from "@partyround/ui/avatar";
  import Header from "$lib/components/header.svelte";
  import { PreviewBody, previewScreenById, previewSeats } from "$lib/modules/dev-preview";
  import { PairDisplayDialog } from "$lib/modules/display/host";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import { Button } from "@partyround/ui/button";
  import { RoomFrame, RoomMenuSheet } from "$lib/modules/room";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const screen = $derived(previewScreenById(page.params.screen ?? ""));
  // ?shell=1 draws the app's top bar above the room, as /app does, so the two bars that dock
  // over a scrolling stage can be seen together.
  const withShell = $derived(page.url.searchParams.get("shell") === "1");
  // The previews seat the same players as a room does, so their avatars wear seat colours.
  providePlayerSeats(() => previewSeats.map((seat) => seat.name));

  // The band in the words a real room uses, so a preview in Russian is Russian throughout.
  const MODE_LABELS = {
    "Who Am I": m.room_layout_mode_whoami,
    Quiz: m.room_layout_mode_quiz,
    Board: boardName,
  } as const;

  const SIGNAL_LABELS = {
    live: m.room_layout_signal_live,
    syncing: m.room_layout_signal_syncing,
    reconnecting: m.room_layout_reconnecting,
    offline: m.room_layout_signal_offline,
  } as const;

  const PREVIEW_MAX_PLAYERS = 8;
  const PREVIEW_ROOM_CODE = "FRI42K";
  // ?menu=1 opens the room's sheet, as a tap on ⋯ or on the room's name does.
  let menuOpen = $state(page.url.searchParams.get("menu") === "1");

  // The lobby shows the TV in its own card; every other phase keeps it in the band, as the
  // room page does for its host.
  const inLobby = $derived(
    screen?.body._tag === "Lobby" || (screen?.body._tag === "Loading" && !screen.body.inGame),
  );
  // The bar speaks for the room, as the room page's does: where it stands, and its game as part
  // of that.
  const roomStatus = $derived.by(() => {
    if (!screen) return "";
    const game = MODE_LABELS[screen.mode]();
    if (screen.body._tag === "Lobby" && screen.body.betweenGames) return m.room_status_pick_game();
    return inLobby ? m.room_status_game_lobby({ game }) : m.room_status_playing({ game });
  });
</script>

<svelte:head>
  <title>{screen?.title ?? "Unknown preview"}</title>
</svelte:head>

<div class={["preview-shell", withShell && "has-app-bar"]}>
  {#if withShell}<Header />{/if}
  {#if screen}
    <RoomFrame
      name="Friday night"
      mark="partyround"
      meta={[roomStatus]}
      signal={screen.signal}
      signalLabel={SIGNAL_LABELS[screen.signal]()}
      stage={inLobby}
      night={screen.id === "loading-night"}
      host
      backHref="/dev/room"
      backLabel="All previews"
      statusLabel="Room status"
      onNameTap={() => (menuOpen = true)}
    >
      {#snippet actions()}
        <PairDisplayDialog roomCode={PREVIEW_ROOM_CODE} />
        <Button
          variant="secondary"
          size="chrome"
          aria-label={m.room_menu_open()}
          onclick={() => (menuOpen = true)}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      {/snippet}
      <PreviewBody body={screen.body} />
    </RoomFrame>
    <RoomMenuSheet
      bind:open={menuOpen}
      name="Friday night"
      meta={[roomStatus, m.room_layout_players_max({ count: PREVIEW_MAX_PLAYERS })]}
      leaveHref="/dev/room"
    />
  {:else}
    <p>No preview named “{page.params.screen}”. <a href="/dev/room">See all previews</a>.</p>
  {/if}
</div>

<style>
  /* The app's bar height, as the /app layout sets it, for the room's band to dock under. */
  .preview-shell.has-app-bar {
    --app-header-height: calc(var(--space-14) + var(--safe-top));
    padding-top: var(--app-header-height);
  }

  /* As in /app: a phone's room hides the app's bar and leaves the top to the room's own. */
  @media (max-width: 639px) {
    .preview-shell.has-app-bar:has(:global(.room-page)) {
      padding-top: 0;
    }
  }

  .preview-shell {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    background: var(--color-background);
    color: var(--color-foreground);
  }
</style>
