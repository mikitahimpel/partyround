<script lang="ts">
  import { setContext, type Snippet } from "svelte";
  import type { MarkName } from "@partyround/display-model";
  import type { RoomSignal } from "../room-session";
  import RoomStatusBand from "./room-status-band.svelte";
  import { ROOM_LAYOUT_KEY, type RoomShape } from "./room-layout";

  type Props = {
    name: string;
    meta: ReadonlyArray<string>;
    signal: RoomSignal;
    signalLabel: string;
    backHref: string;
    backLabel: string;
    statusLabel: string;
    actions?: Snippet;
    mark?: MarkName;
    /** The room has not arrived yet: the mark's place is held by a placeholder. */
    markPending?: boolean;
    /** The lobby: the stage fills the window down to its bar. */
    stage?: boolean;
    /** A game night's room, so a skeleton draws the night's card above the game. */
    night?: boolean;
    /** The viewer runs the room. */
    host?: boolean;
    children: Snippet;
  };

  let { children, stage = false, night = false, host = false, ...band }: Props = $props();

  // A skeleton anywhere in the room takes the shape the loaded phase will have.
  setContext(ROOM_LAYOUT_KEY, (): RoomShape => ({
    layout: stage ? "stage" : "game",
    night,
    host,
  }));
</script>

<div class={["room-page", stage && "is-stage"]}>
  <div class="room-page__band"><RoomStatusBand {...band} /></div>
  <main class="room-stage">
    {@render children()}
  </main>
</div>

<style>
  .room-page {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    width: min(100%, calc(var(--page-width) + 2 * var(--page-gutter)));
    margin-inline: auto;
    padding: 0 var(--page-gutter) var(--space-16);
  }

  /* The room's header docks under the app's while the stage scrolls, a panel of the same
     material, so the two never slide over each other. */
  .room-page__band {
    position: sticky;
    z-index: 20;
    top: calc(var(--app-header-height, 0px) + var(--space-2));
  }

  .room-stage {
    min-width: 0;
  }

  /* The lobby fills the window down to its bar, which rests on the bottom edge even when the
     stage is shorter than the window; the page ends at the bar, not below it. */
  .room-page.is-stage {
    min-height: 100%;
    padding-bottom: 0;
  }

  .is-stage .room-stage,
  .is-stage .room-stage > :global(*) {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  /* A results screen (a phase marked .room-fill) fills the window the same way, so its one bar
     rests on the bottom edge too: every block between the stage and the phase passes the
     height down. */
  /* min-height for a page in a stretched grid row (the app), flex for one in a flex column (the
     /dev/room preview). */
  .room-page:has(:global(.room-fill)) {
    flex: 1;
    min-height: 100%;
    padding-bottom: 0;
  }

  .room-page:has(:global(.room-fill)) .room-stage,
  .room-stage :global(*:has(.room-fill)) {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  .room-stage :global(.room-fill) {
    flex: 1;
  }

  @media (min-width: 1024px) {
    .room-page {
      gap: var(--space-8);
    }
  }
</style>
