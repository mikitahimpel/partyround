<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { ArrowRight, Plug } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    CONNECTED_APPS_KEY,
    connectedAppsAtom,
    revokeConnectedAppAtom,
  } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { CLAUDE_PAGE_PATH, mcpUrlFor } from "$lib/modules/claude";
  import * as m from "$lib/paraglide/messages";

  const apps = fromAtom(connectedAppsAtom);
  const connected = $derived(AsyncResult.getOrElse(apps.current, () => []));
  const revoke = useAtomAction(revokeConnectedAppAtom);
  const mcpUrl = $derived(mcpUrlFor(globalThis.location?.origin ?? ""));

  const connectedOn = (at: number) =>
    new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  function handleRevoke(clientId: string) {
    if (revoke.isRunning) return;
    revoke.trigger({ params: { clientId }, reactivityKeys: [CONNECTED_APPS_KEY] });
  }
</script>

<Section
  title={m.dashboard_connected_apps_title()}
  description={m.dashboard_connected_apps_subtitle()}
>
  {#snippet media()}<Plug aria-hidden="true" />{/snippet}

  {#if connected.length > 0}
    <RowList>
      {#each connected as app (app.clientId)}
        <Row
          title={app.name}
          detail={m.dashboard_connected_apps_since({ date: connectedOn(app.connectedAt) })}
          indented
        >
          {#snippet trailing()}
            <Button
              variant="secondary"
              size="sm"
              disabled={revoke.isRunning}
              onclick={() => handleRevoke(app.clientId)}
            >
              {m.dashboard_connected_apps_disconnect()}
            </Button>
          {/snippet}
        </Row>
      {/each}
    </RowList>
  {:else}
    <div class="connected__empty">
      <p>{m.dashboard_connected_apps_empty()}</p>
      <code>{mcpUrl}</code>
      <Button href={CLAUDE_PAGE_PATH} variant="secondary" size="sm">
        {m.dashboard_connected_apps_how()}
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  {/if}
</Section>

<style>
  .connected__empty p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .connected__empty {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
  }

  /* The address can wrap, so it takes the field radius, never a capsule's. */
  .connected__empty code {
    justify-self: stretch;
    overflow-wrap: anywhere;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-caption);
    background: var(--color-surface-sunken);
    border-radius: var(--field-radius);
    user-select: all;
  }
</style>
