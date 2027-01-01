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
    /** A tap on the room's name, which opens the room's sheet. */
    onNameTap?: () => void;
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

  /* The room's header docks under the app's while the stage scrolls, both solid, so the two
     never slide over each other. The gap between them is filled with the page's colour too, so
     the stage never shows through a strip between the bars. */
  .room-page__band {
    position: sticky;
    z-index: 20;
    top: calc(var(--app-header-height, 0px) + var(--space-2));
  }

  .room-page__band::before {
    position: absolute;
    right: calc(-1 * var(--space-3));
    bottom: 100%;
    left: calc(-1 * var(--space-3));
    height: var(--space-2);
    background: var(--color-background);
    content: "";
  }

  .room-stage {
    min-width: 0;
  }

  /* A phone's room is the room's bar alone at the top, fixed to the window (a sticky bar
     jumped in iPhone web views while their toolbars collapsed): the safe area is its own padding,
     on the page's colour, and the page starts below it. */
  @media (max-width: 639px) {
    .room-page {
      gap: var(--space-3);
      padding-top: calc(var(--room-bar-height) + var(--safe-top) + var(--space-3));
    }

    .room-page__band {
      position: fixed;
      top: 0;
      right: 0;
      left: 0;
      padding: var(--safe-top) var(--page-gutter) 0;
      background: var(--color-background);
    }

    .room-page__band::before {
      display: none;
    }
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

  @media (min-width: 1024px) {
    .room-page {
      gap: var(--space-8);
    }
  }
</style>
