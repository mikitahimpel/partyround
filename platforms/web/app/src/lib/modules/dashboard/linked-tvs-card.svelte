<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { Tv } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    LINKED_DISPLAYS_KEY,
    linkedDisplaysAtom,
    unlinkDisplayAtom,
  } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  const tvs = fromAtom(linkedDisplaysAtom);
  const linked = $derived(AsyncResult.getOrElse(tvs.current, () => []));
  const unlink = useAtomAction(unlinkDisplayAtom);

  const linkedOn = (at: number) =>
    new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  function handleUnlink(displayId: string) {
    if (unlink.isRunning) return;
    if (!window.confirm(m.dashboard_linked_tvs_unlink_confirm())) return;
    unlink.trigger({ params: { displayId }, reactivityKeys: [LINKED_DISPLAYS_KEY] });
  }
</script>

<Section title={m.dashboard_linked_tvs_title()} description={m.dashboard_linked_tvs_subtitle()}>
  {#snippet media()}<Tv aria-hidden="true" />{/snippet}

  {#if linked.length > 0}
    <ul class="tvs__list">
      {#each linked as tv (tv.displayId)}
        <li>
          <div class="tvs__tv">
            <strong>{m.dashboard_linked_tvs_device()}</strong>
            <span>
              {m.dashboard_linked_tvs_since({ date: linkedOn(tv.linkedAt) })}{#if tv.roomCode}
                · {m.dashboard_linked_tvs_showing({ code: tv.roomCode })}{/if}
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={unlink.isRunning}
            onclick={() => handleUnlink(tv.displayId)}
          >
            {m.dashboard_linked_tvs_unlink()}
          </Button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="tvs__empty">{m.dashboard_linked_tvs_empty()}</p>
  {/if}
</Section>

<style>
  .tvs__empty {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .tvs__list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tvs__list li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    background: var(--color-surface-sunken);
    border-radius: var(--card-nested-radius);
  }

  .tvs__tv {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .tvs__tv strong {
    color: var(--color-foreground);
    font-size: var(--text-body);
  }

  .tvs__tv span {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
</style>
