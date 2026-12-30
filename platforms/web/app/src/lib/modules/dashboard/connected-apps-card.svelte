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
    border-radius: var(--card-nested-radius);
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
    justify-items: start;
    gap: var(--space-2);
  }

  .connected__empty code {
    justify-self: stretch;
  }

  .connected__empty code {
    overflow-wrap: anywhere;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-caption);
    background: var(--color-surface-sunken);
    border-radius: var(--control-radius);
    user-select: all;
  }
</style>
