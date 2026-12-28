<script lang="ts">
  import { AsyncResult } from "effect/reactivity";
  import { Plug } from "@lucide/svelte";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    CONNECTED_APPS_KEY,
    connectedAppsAtom,
    revokeConnectedAppAtom,
  } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  // Claude and other MCP clients connect here; the web app proxies `/api` to the API Worker.
  const MCP_PATH = "/api/mcp";

  const apps = fromAtom(connectedAppsAtom);
  const connected = $derived(AsyncResult.getOrElse(apps.current, () => []));
  const revoke = useAtomAction(revokeConnectedAppAtom);
  const mcpUrl = $derived(`${globalThis.location?.origin ?? ""}${MCP_PATH}`);

  const connectedOn = (at: number) =>
    new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  function handleRevoke(clientId: string) {
    if (revoke.isRunning) return;
    revoke.trigger({ params: { clientId }, reactivityKeys: [CONNECTED_APPS_KEY] });
  }
</script>

<section class="connected" aria-labelledby="connected-apps-title">
  <header class="connected__head">
    <span class="connected__icon"><Plug aria-hidden="true" /></span>
    <div>
      <h2 id="connected-apps-title">{m.dashboard_connected_apps_title()}</h2>
      <p>{m.dashboard_connected_apps_subtitle()}</p>
    </div>
  </header>

  {#if connected.length > 0}
    <ul class="connected__list">
      {#each connected as app (app.clientId)}
        <li>
          <div class="connected__app">
            <strong>{app.name}</strong>
            <span>{m.dashboard_connected_apps_since({ date: connectedOn(app.connectedAt) })}</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={revoke.isRunning}
            onclick={() => handleRevoke(app.clientId)}
          >
            {m.dashboard_connected_apps_disconnect()}
          </Button>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="connected__empty">
      <p>{m.dashboard_connected_apps_empty()}</p>
      <code>{mcpUrl}</code>
    </div>
  {/if}
</section>

<style>
  .connected {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .connected__head {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .connected__icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    color: var(--color-accent-text);
    background: var(--color-accent-soft);
    border-radius: var(--radius-lg);
  }

  .connected__icon :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }

  h2 {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
  }

  .connected__head p,
  .connected__empty p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .connected__list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .connected__list li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    background: var(--color-surface-sunken);
    border-radius: var(--radius-lg);
  }

  .connected__app {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .connected__app strong {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .connected__app span {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .connected__empty {
    display: grid;
    gap: var(--space-2);
  }

  .connected__empty code {
    overflow-wrap: anywhere;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-caption);
    background: var(--color-surface-sunken);
    border-radius: var(--radius-md);
    user-select: all;
  }
</style>
