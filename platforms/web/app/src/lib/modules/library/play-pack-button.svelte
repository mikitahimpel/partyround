<script lang="ts">
  import { Exit } from "effect";
  import { Play } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { playPackAtom } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  type Props = { pack: Pack };

  let { pack }: Props = $props();

  const play = useAtomAction(playPackAtom);
  let opening = $state(false);

  async function open() {
    if (opening) return;
    opening = true;
    const exit = await play.trigger({ pack });
    if (Exit.isFailure(exit)) {
      opening = false;
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    await goto(`/app/room/${exit.value.code}`);
  }
</script>

<Button onclick={open} disabled={opening} title={m.pack_play_hint()}>
  <Play aria-hidden="true" />
  {opening ? m.pack_play_opening() : m.pack_play()}
</Button>
