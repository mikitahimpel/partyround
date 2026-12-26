<script lang="ts">
  import { fromAtom } from "@partyround/atom-svelte";
  import { displayPairingAtom, type PairingState } from "@partyround/client-session";
  import * as m from "$lib/paraglide/messages";
  import DisplayNotice from "./display-notice.svelte";
  import { keepDisplay } from "./display-storage";
  import PairedRoom from "./paired-room.svelte";
  import PairingScreen from "./pairing-screen.svelte";

  let { origin }: { origin: string } = $props();

  const pairing = fromAtom(displayPairingAtom);

  $effect(() => {
    keepDisplay(pairing.current);
  });

  const pairUrlOf = (code: string) => `${origin}/app/pair?code=${encodeURIComponent(code)}`;

  function noticeOf(state: PairingState) {
    switch (state._tag) {
      case "Checking":
        return { title: m.display_notice_checking(), busy: true };
      case "Expired":
        return { title: m.display_notice_expired(), busy: true };
      case "Revoked":
        return { title: m.display_notice_revoked_title(), body: m.display_notice_revoked_body() };
      default:
        return { title: m.display_notice_registering(), busy: true };
    }
  }
</script>

{#if pairing.current._tag === "Unpaired"}
  <PairingScreen
    code={pairing.current.code}
    expiresAt={pairing.current.expiresAt}
    pairUrl={pairUrlOf(pairing.current.code)}
  />
{:else if pairing.current._tag === "Paired"}
  <PairedRoom roomCode={pairing.current.roomCode} display={pairing.current.display} {origin} />
{:else}
  <DisplayNotice {...noticeOf(pairing.current)} />
{/if}
