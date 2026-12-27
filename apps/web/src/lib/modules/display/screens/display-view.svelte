<script lang="ts">
  import { TvScreen, type StatusLooks, type StatusLook } from "@partyround/display-screen";
  import ScreenFrame from "../kit/screen-frame.svelte";
  import PairingScreen from "./pairing-screen.svelte";
  import RoomScreen from "./room-screen.svelte";
  import StatusStage from "./status-stage.svelte";

  type Props = { screen: TvScreen; now: number; looks: StatusLooks; demoUrl: string | null };
  let { screen, now, looks, demoUrl }: Props = $props();

  // Pairing and the room draw their own screens; every other moment is a status look.
  const statusOf: (screen: TvScreen) => StatusLook | null = TvScreen.$match({
    Starting: () => looks.starting,
    Pairing: () => null,
    CodeExpired: () => looks.codeExpired,
    Revoked: () => looks.revoked,
    LoadingRoom: () => looks.loadingRoom,
    RoomMissing: () => looks.roomMissing,
    InRoom: () => null,
  });
  const status = $derived(statusOf(screen));
</script>

{#if screen._tag === "Pairing"}
  <PairingScreen
    code={screen.code}
    pairUrl={screen.pairUrl}
    expiresAt={screen.expiresAt}
    {now}
    {demoUrl}
  />
{:else if screen._tag === "InRoom"}
  <RoomScreen
    room={screen.room}
    connection={screen.connection}
    stage={screen.stage}
    {now}
    {looks}
  />
{:else if status !== null}
  {#key screen._tag}
    <ScreenFrame>
      <StatusStage look={status} />
    </ScreenFrame>
  {/key}
{/if}
