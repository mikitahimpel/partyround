<script lang="ts">
  import { PlayerAvatar as AvatarCircle } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  export type PresenceMode =
    | "ready"
    | "submitted-roles"
    | "answered"
    | "revealed"
    | "standings";

  export type PresenceLayout = "rail" | "strip";

  export type PresenceItem = {
    id: string;
    displayName: string;
    isCurrent: boolean;
    isAdmin?: boolean;
    /** Mode-specific state: ready/submitted/answered = boolean; standings = numeric score. */
    state: boolean | number;
  };

  type Props = {
    mode: PresenceMode;
    layout: PresenceLayout;
    items: ReadonlyArray<PresenceItem>;
    label?: string;
    eyebrow?: string;
    counterCurrent?: number;
    counterTotal?: number;
  };

  let { mode, layout, items, label, eyebrow, counterCurrent, counterTotal }: Props = $props();

  const total = $derived(items.length);
  const activeCount = $derived(
    mode === "standings"
      ? 0
      : items.filter((item) => item.state === true).length,
  );
  const displayedCount = $derived(counterCurrent ?? activeCount);
  const displayedTotal = $derived(counterTotal ?? total);

  const eyebrowLabel = $derived(eyebrow ?? defaultEyebrow(mode));
  const subLabel = $derived(label ?? defaultLabel(mode));

  function defaultEyebrow(modeName: PresenceMode) {
    switch (modeName) {
      case "ready":
        return m.game_presence_ready_eyebrow();
      case "submitted-roles":
        return m.game_presence_submitted_roles_eyebrow();
      case "answered":
        return m.game_presence_answered_eyebrow();
      case "revealed":
        return m.game_presence_revealed_eyebrow();
      case "standings":
        return m.game_presence_standings_eyebrow();
    }
  }

  function defaultLabel(modeName: PresenceMode) {
    switch (modeName) {
      case "ready":
        return m.game_presence_ready_label();
      case "submitted-roles":
        return m.game_presence_submitted_label();
      case "answered":
        return m.game_presence_answered_label();
      case "revealed":
        return m.game_presence_revealed_label();
      case "standings":
        return m.game_presence_players_label();
    }
  }

  const showCounter = $derived(mode !== "standings");

  function pad(n: number) {
    return n.toString().padStart(2, "0");
  }

  function formatCounter(n: number) {
    return mode === "ready" ? String(n) : pad(n);
  }

  function rowLabel(item: PresenceItem) {
    return item.isCurrent ? m.game_player_list_you() : item.displayName;
  }

  function activeStatusLabel(modeName: PresenceMode) {
    switch (modeName) {
      case "ready":
        return m.game_player_list_status_ready();
      case "submitted-roles":
        return m.game_presence_status_submitted();
      case "answered":
        return m.game_presence_status_answered();
      case "revealed":
        return m.game_presence_status_revealed();
      case "standings":
        return m.game_presence_status_score();
    }
  }

  function pendingStatusLabel(modeName: PresenceMode) {
    switch (modeName) {
      case "ready":
      case "answered":
        return m.game_player_list_status_waiting();
      case "submitted-roles":
        return m.game_presence_status_pending();
      case "revealed":
        return m.game_presence_status_hidden();
      case "standings":
        return m.game_presence_status_score();
    }
  }

  function rowStatusLabel(item: PresenceItem) {
    if (mode === "standings") return m.game_presence_status_score();
    return item.state === true ? activeStatusLabel(mode) : pendingStatusLabel(mode);
  }
</script>

<aside
  class="presence-rail layout-{layout}"
  aria-label={m.game_presence_rail_aria()}
  data-mode={mode}
>
  <header class="presence-rail__head">
    <div class="presence-rail__head-text">
      {#if showCounter}
        <span class="presence-rail__counter" aria-live="polite">
          <strong>{formatCounter(displayedCount)}</strong>
          <span class="presence-rail__counter-sep">/</span>
          <span class="presence-rail__counter-total">{formatCounter(displayedTotal)}</span>
          <span class="presence-rail__counter-suffix">{subLabel}</span>
        </span>
      {:else}
        <span class="presence-rail__counter">
          <strong>{pad(total)}</strong>
          <span class="presence-rail__counter-suffix">{subLabel}</span>
        </span>
      {/if}
      <span class="presence-rail__eyebrow">{eyebrowLabel}</span>
    </div>
  </header>

  <ul class="presence-rail__list" role="list">
    {#each items as item, index (item.id)}
      {@const statusLabel = rowStatusLabel(item)}
      <li
        class="presence-rail__row"
        class:is-current={item.isCurrent}
        class:is-active={item.state === true}
        class:is-leader={mode === "standings" && index === 0 && typeof item.state === "number" && item.state > 0}
        aria-current={item.isCurrent ? "true" : undefined}
      >
        <span class="presence-rail__row-avatar">
          <AvatarCircle name={item.displayName} size="sm" />
        </span>
        <span class="presence-rail__row-name" title={item.displayName}>
          <span class="presence-rail__row-label">{rowLabel(item)}</span>
          {#if item.isAdmin}
            <span class="presence-rail__row-host" aria-label={m.game_player_list_host_aria()}>
              {m.game_player_list_host_pill()}
            </span>
          {/if}
        </span>
        <span class="presence-rail__row-indicator">
          {#if mode === "standings"}
            <span class="presence-rail__score">{typeof item.state === "number" ? item.state : 0}</span>
          {:else}
            <span
              class="presence-rail__row-status"
              class:is-on={item.state === true}
              data-mode={mode}
              aria-label={m.game_presence_status_aria({
                status: statusLabel,
                context: eyebrowLabel,
              })}
            >
              <span class="presence-rail__dot" aria-hidden="true"></span>
              <span class="presence-rail__status-text">{statusLabel}</span>
            </span>
          {/if}
        </span>
      </li>
    {/each}
  </ul>
</aside>

<style>
  .presence-rail {
    --rail-accent: #23b7d2;
    --rail-accent-soft: rgba(35, 183, 210, 0.16);
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.95rem;
    padding: 1.2rem 1.15rem 1rem;
    background: rgba(255, 255, 255, 0.74);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
    color: #101014;
  }

  .presence-rail[data-mode="answered"],
  .presence-rail[data-mode="submitted-roles"] {
    --rail-accent: #23b7d2;
    --rail-accent-soft: rgba(35, 183, 210, 0.16);
  }

  .presence-rail.layout-rail {
    position: sticky;
    top: 4.75rem;
    min-width: 0;
    align-self: start;
  }

  .presence-rail.layout-strip {
    flex-direction: column;
    gap: 0.65rem;
    padding: 0.85rem 1rem;
  }

  .presence-rail.layout-strip .presence-rail__list {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0.5rem 0.8rem;
  }

  .presence-rail.layout-strip .presence-rail__row {
    flex: 0 1 auto;
    min-width: 0;
    padding: 0.4rem 0.65rem;
    background: rgba(16, 16, 20, 0.025);
    border: 1px solid rgba(16, 16, 20, 0.06);
    border-radius: 999px;
  }

  .presence-rail.layout-strip .presence-rail__row.is-current {
    background: var(--rail-accent-soft);
    border-color: rgba(35, 183, 210, 0.3);
  }

  .presence-rail__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .presence-rail__head-text {
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
    min-width: 0;
  }

  .presence-rail__counter {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2rem;
    font-weight: 680;
    line-height: 1;
    letter-spacing: 0;
    color: #101014;
    font-variant-numeric: tabular-nums;
  }

  .presence-rail__counter strong {
    font-weight: 680;
  }

  .presence-rail__counter-sep {
    color: rgba(16, 16, 20, 0.32);
    font-weight: 600;
  }

  .presence-rail__counter-total {
    color: rgba(16, 16, 20, 0.42);
    font-weight: 600;
  }

  .presence-rail__counter-suffix {
    margin-left: 0.42rem;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    font-size: 0.7rem;
    font-weight: 780;
    letter-spacing: 0;
    text-transform: uppercase;
    color: rgba(16, 16, 20, 0.6);
  }

  .presence-rail__eyebrow {
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.66rem;
    font-weight: 720;
    letter-spacing: 0;
    line-height: 1;
    text-transform: uppercase;
  }

  .presence-rail__list {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .presence-rail__row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.7rem;
    min-height: 3rem;
    padding: 0.45rem 0.55rem;
    border-radius: var(--radius);
    transition: background 200ms var(--ease-out);
  }

  .presence-rail.layout-rail .presence-rail__row {
    min-height: 4.25rem;
    padding: 0.72rem 0.78rem;
    gap: 0.75rem;
    background: rgba(255, 255, 255, 0.48);
    border: 1px solid rgba(16, 16, 20, 0.06);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.66);
  }

  .presence-rail__row.is-current {
    background: var(--rail-accent-soft);
  }

  .presence-rail.layout-rail .presence-rail__row.is-current {
    background:
      radial-gradient(circle at 96% 24%, rgba(35, 183, 210, 0.12), transparent 5rem),
      rgba(235, 250, 253, 0.82);
    border-color: rgba(35, 183, 210, 0.24);
  }

  .presence-rail__row.is-leader {
    box-shadow: inset 2px 0 0 #ff6a3d;
  }

  .presence-rail__row.is-leader .presence-rail__score {
    color: #ff6a3d;
  }

  .presence-rail__row-avatar {
    flex-shrink: 0;
  }

  .presence-rail__row-name {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    color: #101014;
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .presence-rail.layout-rail .presence-rail__row-name {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.3rem;
    font-size: 0.92rem;
    font-weight: 720;
  }

  .presence-rail__row-host {
    flex-shrink: 0;
    padding: 0.14rem 0.4rem;
    color: #9a3412;
    font-size: 0.6rem;
    font-weight: 780;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: rgba(255, 106, 61, 0.14);
    border-radius: 999px;
  }

  .presence-rail__row-label {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .presence-rail.layout-rail .presence-rail__row-host {
    padding: 0.17rem 0.45rem;
  }

  .presence-rail__row-indicator {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  .presence-rail.layout-rail .presence-rail__row-indicator {
    justify-self: end;
  }

  .presence-rail__row-status {
    display: inline-flex;
    align-items: center;
    gap: 0.34rem;
    min-height: 1.45rem;
    padding: 0.18rem 0.48rem;
    color: rgba(16, 16, 20, 0.56);
    font-size: 0.62rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
    background: rgba(16, 16, 20, 0.055);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .presence-rail__row-status.is-on {
    color: #047857;
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.24);
  }

  .presence-rail__row-status[data-mode="answered"].is-on,
  .presence-rail__row-status[data-mode="submitted-roles"].is-on {
    color: #0f6674;
    background: rgba(35, 183, 210, 0.14);
    border-color: rgba(35, 183, 210, 0.26);
  }

  .presence-rail__row-status[data-mode="revealed"].is-on {
    color: #854d0e;
    background: rgba(245, 215, 92, 0.22);
    border-color: rgba(245, 215, 92, 0.34);
  }

  .presence-rail__dot {
    flex-shrink: 0;
    width: 0.44rem;
    height: 0.44rem;
    border-radius: 999px;
    background: transparent;
    border: 1.5px solid rgba(16, 16, 20, 0.32);
    transition:
      background 300ms var(--ease-out),
      border-color 300ms var(--ease-out),
      transform 300ms var(--ease-out);
  }

  .presence-rail__row-status.is-on .presence-rail__dot {
    background: #16a34a;
    border-color: #16a34a;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
    animation: presence-pop 320ms var(--ease-out);
  }

  .presence-rail__row-status[data-mode="answered"].is-on .presence-rail__dot,
  .presence-rail__row-status[data-mode="submitted-roles"].is-on .presence-rail__dot {
    background: #23b7d2;
    border-color: #23b7d2;
    box-shadow: 0 0 0 3px rgba(35, 183, 210, 0.16);
  }

  .presence-rail__row-status[data-mode="revealed"].is-on .presence-rail__dot {
    background: #f5d75c;
    border-color: #f5d75c;
    box-shadow: 0 0 0 3px rgba(245, 215, 92, 0.22);
  }

  .presence-rail__status-text {
    line-height: 1;
  }

  .presence-rail__score {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1rem;
    font-weight: 680;
    line-height: 1;
    color: #101014;
    font-variant-numeric: tabular-nums;
  }

  @keyframes presence-pop {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.16);
    }
    100% {
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .presence-rail__row-status.is-on .presence-rail__dot {
      animation: none;
    }
  }
</style>
