<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { Tv } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { DISPLAYS_KEY, revokeDisplayAtom, roomDisplaysAtom } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  let { roomCode }: { roomCode: string } = $props();

  const displays = $derived(fromAtom(roomDisplaysAtom(roomCode)));
  const paired = $derived(AsyncResult.getOrElse(displays.current, () => []));
  const revoke = useAtomAction(revokeDisplayAtom);

  function handleRevoke(displayId: string) {
    if (revoke.isRunning) return;
    revoke.trigger({ params: { code: roomCode, displayId }, reactivityKeys: [DISPLAYS_KEY] });
  }
</script>

{#if paired.length > 0}
  <section class="paired">
    <h3>{m.display_host_paired_title()}</h3>
    <ul>
      {#each paired as display, index (display.displayId)}
        <li>
          <Tv class="paired__icon" />
          <span>{m.display_host_screen({ number: index + 1 })}</span>
          <Button
            variant="secondary"
            size="sm"
            disabled={revoke.isRunning}
            onclick={() => handleRevoke(display.displayId)}
          >
            {m.display_host_revoke()}
          </Button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .paired {
    display: grid;
    gap: var(--space-2);
  }

  h3 {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: 600;
  }

  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-body);
  }

  li span {
    flex: 1;
  }

  .paired :global(.paired__icon) {
    width: 1rem;
    height: 1rem;
    color: var(--color-foreground-subtle);
  }
</style>
