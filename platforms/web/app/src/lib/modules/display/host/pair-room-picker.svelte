<script lang="ts">
  import { Exit, Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { goto } from "$app/navigation";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { credentialsAtom, DISPLAYS_KEY, pairDisplayAtom, roomsAtom } from "@partyround/client-session";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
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

<section class="picker">
  <h1>{m.display_pair_title()}</h1>
  <p>{m.display_pair_body({ code: pairingCode })}</p>
  {#if pairError}
    <Alert variant="error">{pairError}</Alert>
  {/if}
  {#if AsyncResult.isSuccess(rooms.current) && owned.length === 0}
    <Alert>{m.display_pair_empty()}</Alert>
  {/if}
  <ul>
    {#each owned as room (room.code)}
      <li>
        <span class="picker__name">{room.name}</span>
        <span class="picker__code">{room.code}</span>
        <Button size="sm" disabled={pair.isRunning} onclick={() => showRoom(room.code)}>
          {m.display_pair_choose()}
        </Button>
      </li>
    {/each}
  </ul>
</section>

<style>
  .picker {
    display: grid;
    gap: var(--space-4);
    width: min(100% - 2rem, 32rem);
    margin: var(--space-10) auto;
  }

  h1 {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
  }

  .picker__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .picker__code {
    color: var(--color-foreground-subtle);
    font-variant-numeric: tabular-nums;
  }
</style>
