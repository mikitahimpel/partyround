<script lang="ts">
  import { Exit } from "effect";
  import { Sparkles } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { exampleNightAtom } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { exampleNightRounds } from "./example-night";

  const make = useAtomAction(exampleNightAtom);

  async function makeNight() {
    if (make.isRunning) return;
    const rounds = exampleNightRounds(getLocale());
    const exit = await make.trigger({ title: m.nights_example_night_title(), rounds });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    await goto(`/app/nights/${exit.value.id}`);
  }
</script>

<Button onclick={makeNight} disabled={make.isRunning}>
  <Sparkles aria-hidden="true" />
  {make.isRunning ? m.nights_example_busy() : m.nights_example_action()}
</Button>
