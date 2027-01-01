<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { ArrowRight, Plug } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    CONNECTED_APPS_KEY,
    connectedAppsAtom,
    revokeConnectedAppAtom,
  } from "@partyround/client-session";
  import type { ConnectedApp } from "@partyround/protocol-auth";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { CLAUDE_PAGE_PATH, mcpUrlFor } from "$lib/modules/claude";
  import * as m from "$lib/paraglide/messages";

  const apps = fromAtom(connectedAppsAtom);
  const connected = $derived(AsyncResult.getOrElse(apps.current, () => []));
  const revoke = useAtomAction(revokeConnectedAppAtom);
  const mcpUrl = $derived(mcpUrlFor(globalThis.location?.origin ?? ""));

  const dayOf = (at: number) =>
    new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  const timeOf = (at: number) =>
    new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  // A use from today reads better as its time: several devices are often used the same day.
  const usedOn = (at: number) =>
    dayOf(at) === dayOf(Date.now()) ? timeOf(at) : dayOf(at);

  const lastUsed = (app: ConnectedApp) =>
    app.lastUsedAt === null
      ? m.dashboard_connected_apps_unused()
      : m.dashboard_connected_apps_used({ date: usedOn(app.lastUsedAt) });

  function handleRevoke(app: ConnectedApp) {
    if (revoke.isRunning) return;
    const confirmed = window.confirm(
      m.dashboard_connected_apps_disconnect_confirm({ name: app.name }),
    );
    if (!confirmed) return;
    const params = { clientId: app.clientId };
    revoke.trigger({ params, reactivityKeys: [CONNECTED_APPS_KEY] });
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
          wrapDetail
          indented
        >
          {#snippet detail()}
            <span class="connected__line">
              {m.dashboard_connected_apps_since({ date: dayOf(app.connectedAt) })}
            </span>
            <span class="connected__line">{lastUsed(app)}</span>
          {/snippet}
          {#snippet trailing()}
            <Button
              variant="secondary"
              size="sm"
              disabled={revoke.isRunning}
              onclick={() => handleRevoke(app)}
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

  /* Connected and last used each take a line: side by side they run out of room on a phone. */
  .connected__line {
    display: block;
  }

  .connected__empty {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
  }

  /* A value to copy, not a field: no well or plate, so only an input looks like one. */
  .connected__empty code {
    overflow-wrap: anywhere;
    color: var(--color-foreground);
    font-size: var(--text-caption);
    user-select: all;
  }

</style>
