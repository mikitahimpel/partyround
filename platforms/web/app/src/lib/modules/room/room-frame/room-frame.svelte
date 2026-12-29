<script lang="ts">
  import type { Snippet } from "svelte";
  import type { MarkName } from "@partyround/display-model";
  import type { RoomSignal } from "../room-session";
  import RoomStatusBand from "./room-status-band.svelte";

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
    children: Snippet;
  };

  let { children, ...band }: Props = $props();
</script>

<div class="room-page">
  <RoomStatusBand {...band} />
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

  .room-stage {
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .room-page {
      gap: var(--space-8);
    }
  }
</style>
