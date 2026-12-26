<script lang="ts">
  import type { ConnectionState } from "@partyround/client-session";
  import * as m from "$lib/paraglide/messages";

  let { connection }: { connection: ConnectionState } = $props();

  function labelOf(state: ConnectionState) {
    switch (state._tag) {
      case "Open":
        return m.display_connection_live();
      case "Idle":
      case "Connecting":
        return m.display_connection_connecting();
      case "Reconnecting":
        return m.display_connection_reconnecting();
      case "Closed":
        return m.display_connection_offline();
    }
  }
</script>

<span class={["pill", { "is-live": connection._tag === "Open" }]} aria-live="polite">
  <i aria-hidden="true"></i>{labelOf(connection)}
</span>

<style>
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 0.5em;
    padding: 0.3em 0.8em;
    color: var(--color-warning);
    font-size: 0.85em;
    font-weight: 600;
    background: var(--color-warning-soft);
    border-radius: var(--radius-full);
  }

  .pill i {
    width: 0.5em;
    height: 0.5em;
    background: currentColor;
    border-radius: var(--radius-full);
  }

  .pill.is-live {
    color: var(--color-success);
    background: var(--color-success-soft);
  }
</style>
