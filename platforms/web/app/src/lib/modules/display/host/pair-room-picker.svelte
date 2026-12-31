<script lang="ts">
  import { Exit, Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { goto } from "$app/navigation";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { credentialsAtom, DISPLAYS_KEY, pairDisplayAtom, roomsAtom } from "@partyround/client-session";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { toast } from "@partyround/ui/toast";
  import { resultError } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  let { pairingCode }: { pairingCode: string } = $props();

  const rooms = fromAtom(roomsAtom);
  const credentials = fromAtom(credentialsAtom);
  const pair = useAtomAction(pairDisplayAtom);
  const userId = $derived(Option.getOrNull(credentials.current)?.userId ?? null);
  const owned = $derived(
    AsyncResult.getOrElse(rooms.current, () => []).filter((room) => room.createdBy === userId),
  );
  const pairError = $derived(resultError(pair.result, m.display_host_error()));

  async function showRoom(roomCode: string) {
    if (pair.isRunning) return;
    const exit = await pair.trigger({
      params: { code: roomCode },
      payload: { pairingCode },
      reactivityKeys: [DISPLAYS_KEY],
    });
    if (Exit.isFailure(exit)) return;
    toast.success(m.display_host_success());
    await goto(`/app/room/${roomCode}`);
  }
</script>

<!-- An /app page like the others: the header's column, the title and the TV's code under it,
     and the host's rooms as rows on a card, each with its one step. -->
<AppPage>
  <AppPageHeader
    title={m.display_pair_title()}
    subtitle={m.display_pair_body({ code: pairingCode })}
  />
  {#if pairError}
    <Alert variant="error">{pairError}</Alert>
  {/if}
  {#if AsyncResult.isSuccess(rooms.current) && owned.length === 0}
    <Alert>{m.display_pair_empty()}</Alert>
  {/if}
  {#if owned.length > 0}
    <Section>
      <RowList>
        {#each owned as room (room.code)}
          <Row title={room.name} detail={room.code}>
            {#snippet trailing()}
              <Button size="sm" disabled={pair.isRunning} onclick={() => showRoom(room.code)}>
                {m.display_pair_choose()}
              </Button>
            {/snippet}
          </Row>
        {/each}
      </RowList>
    </Section>
  {/if}
</AppPage>
