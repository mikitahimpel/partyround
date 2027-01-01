<script lang="ts">
  import {
    TvScreen,
    type HostRemote,
    type StatusLooks,
    type StatusLook,
  } from "@partyround/client-display";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import PairingScreen from "./pairing-screen.svelte";
  import RoomCodeMissing from "./room-code-missing.svelte";
  import RoomScreen from "./room-screen.svelte";
  import StatusStage from "./status-stage.svelte";

  type Props = {
    screen: TvScreen;
    now: number;
    looks: StatusLooks;
    demoUrl: string | null;
    /** The display's own address, for the pairing screen's room-code field. */
    liveUrl?: string;
    /** A room this screen was asked to show by its code. */
    watchRoom?: string | null;
    remote?: HostRemote | null;
  };
  let {
    screen,
    now,
    looks,
    demoUrl,
    liveUrl = "/display",
    watchRoom = null,
    remote = null,
  }: Props = $props();

  // Pairing and the room draw their own screens; every other moment is a status look.
  const statusOf: (screen: TvScreen) => StatusLook | null = TvScreen.$match({
    Starting: () => looks.starting,
    Pairing: () => null,
    CodeExpired: () => looks.codeExpired,
    Revoked: () => looks.revoked,
    LoadingRoom: () => looks.loadingRoom,
    RoomMissing: () => looks.roomMissing,
    InRoom: () => null,
    // Only the Apple TV app links to an account; a browser display never asks to, so it would
    // only get here after a link made elsewhere, and waits for a room like a fresh screen.
    Linked: () => looks.starting,
  });
  const status = $derived(statusOf(screen));
</script>

{#if screen._tag === "RoomMissing" && watchRoom !== null}
  <RoomCodeMissing code={watchRoom} {liveUrl} />
{:else if screen._tag === "Pairing"}
  <PairingScreen
    code={screen.code}
    pairUrl={screen.pairUrl}
    expiresAt={screen.expiresAt}
    {now}
    {demoUrl}
    {liveUrl}
  />
{:else if screen._tag === "InRoom"}
  <RoomScreen
    room={screen.room}
    connection={screen.connection}
    stage={screen.stage}
    {now}
    {looks}
    {remote}
  />
{:else if status !== null}
  {#key screen._tag}
    <ScreenFrame>
      <StatusStage look={status} />
    </ScreenFrame>
  {/key}
{/if}
