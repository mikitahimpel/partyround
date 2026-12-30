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
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  const tvs = fromAtom(linkedDisplaysAtom);
  const linked = $derived(AsyncResult.getOrElse(tvs.current, () => []));
  const unlink = useAtomAction(unlinkDisplayAtom);

  const linkedOn = (at: number) =>
    new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  function tvDetail(tv: { readonly linkedAt: number; readonly roomCode?: string | null }) {
    const since = m.dashboard_linked_tvs_since({ date: linkedOn(tv.linkedAt) });
    if (!tv.roomCode) return since;
    return `${since} · ${m.dashboard_linked_tvs_showing({ code: tv.roomCode })}`;
  }

  function handleUnlink(displayId: string) {
    if (unlink.isRunning) return;
    if (!window.confirm(m.dashboard_linked_tvs_unlink_confirm())) return;
    unlink.trigger({ params: { displayId }, reactivityKeys: [LINKED_DISPLAYS_KEY] });
  }
</script>

<Section title={m.dashboard_linked_tvs_title()} description={m.dashboard_linked_tvs_subtitle()}>
  {#snippet media()}<Tv aria-hidden="true" />{/snippet}

  {#if linked.length > 0}
    <RowList>
      {#each linked as tv (tv.displayId)}
        <Row title={m.dashboard_linked_tvs_device()} detail={tvDetail(tv)} indented>
          {#snippet trailing()}
            <Button
              variant="secondary"
              size="sm"
              disabled={unlink.isRunning}
              onclick={() => handleUnlink(tv.displayId)}
            >
              {m.dashboard_linked_tvs_unlink()}
            </Button>
          {/snippet}
        </Row>
      {/each}
    </RowList>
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
</style>
