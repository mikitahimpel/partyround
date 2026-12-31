<script lang="ts">
  import { Check } from "@lucide/svelte";
  import { PlayerAvatar, playerColor } from "@partyround/ui/avatar";
  import type { ImageRef } from "@partyround/schema";
  import { Badge } from "@partyround/ui/badge";
  import PackImage from "../../core/pack-image/pack-image.svelte";
  import * as m from "$lib/paraglide/messages";
  import type { RoleTileState } from "../who-am-i-view";

  type Props = {
    holder: string;
    roleName: string | null;
    state: RoleTileState;
    isYou: boolean;
    isTurn: boolean;
    /** The role's portrait; the game sends it only to players who may see the name. */
    image?: ImageRef;
  };

  let { holder, roleName, state, isYou, isTurn, image }: Props = $props();

  const STATE_LABEL = {
    hidden: m.game_whoami_tile_hidden,
    "in-play": m.game_whoami_tile_in_play,
    guessed: m.game_whoami_tile_guessed,
    "not-guessed": m.game_whoami_tile_not_guessed,
  } as const satisfies Record<RoleTileState, () => string>;

  const holderLabel = $derived(isYou ? m.game_player_list_you() : holder);
</script>

<article
  class={["role-tile", isTurn && "is-turn"]}
  data-state={state}
  style:--tile-color={playerColor(holder)}
  aria-current={isTurn ? "true" : undefined}
>
  <header class="role-tile__holder">
    <PlayerAvatar name={holder} size="sm" />
    <span class="role-tile__holder-name" title={holder}>{holderLabel}</span>
    {#if isTurn}
      <Badge variant="accent">{m.game_whoami_tile_guessing()}</Badge>
    {/if}
  </header>

  {#if state === "hidden" || roleName === null}
    <div class="role-tile__cover" aria-hidden="true">
      <span></span>
      <span></span>
    </div>
  {:else}
    {#if image}
      <div class="role-tile__portrait">
        <PackImage {image} fallbackAlt={roleName} />
      </div>
    {/if}
    <p class="role-tile__name">{roleName}</p>
  {/if}

  <p class="role-tile__state">
    {#if state === "guessed"}<Check strokeWidth={2.25} aria-hidden="true" />{/if}
    {STATE_LABEL[state]()}
  </p>
</article>

<style>
  .role-tile__portrait {
    overflow: hidden;
    border-radius: var(--control-radius);
    aspect-ratio: 4 / 3;
  }

  .role-tile__portrait:empty {
    display: none;
  }

  .role-tile {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-width: 0;
    /* Text keeps the tile's corner radius from its side. */
    padding: var(--card-nested-radius);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--shadow-xs);
  }

  .role-tile.is-turn {
    background: color-mix(in oklch, var(--color-accent-soft) 60%, var(--color-surface));
    border-color: color-mix(in oklch, var(--color-accent) 55%, transparent);
  }

  .role-tile__holder {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .role-tile__holder-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-tile__name {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
    overflow-wrap: break-word;
    hyphens: manual;
    text-wrap: balance;
  }

  /* Two redacted lines in the holder's seat colour: a sealed card, not a missing one. */
  .role-tile__cover {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--space-1_5);
    min-height: var(--text-title-3--line-height);
  }

  .role-tile__cover span {
    display: block;
    height: var(--space-2);
    background: color-mix(in oklch, var(--tile-color) 45%, transparent);
    border-radius: var(--pill-radius);
  }

  .role-tile__cover span:first-child {
    width: 72%;
  }

  .role-tile__cover span:last-child {
    width: 44%;
    background: color-mix(in oklch, var(--tile-color) 25%, transparent);
  }

  .role-tile__state {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin: 0;
    margin-top: auto;
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
    line-height: var(--text-caption--line-height);
  }

  .role-tile__state :global(svg) {
    width: var(--space-3);
    height: var(--space-3);
  }

  .role-tile[data-state="guessed"] .role-tile__state {
    color: var(--color-success);
  }

  .role-tile[data-state="not-guessed"] .role-tile__state {
    color: var(--color-danger-text);
  }
</style>
