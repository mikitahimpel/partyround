<script lang="ts">
  import type { GameGuide } from "@partyround/game-sdk";
  import * as m from "$lib/paraglide/messages";
  import RuleText from "./rule-text.svelte";

  type Props = { guide: GameGuide };

  let { guide }: Props = $props();

  const roles = $derived([
    { label: m.game_guide_host(), text: guide.host },
    { label: m.game_guide_players(), text: guide.players },
    { label: m.game_guide_scoring(), text: guide.scoring },
    { label: m.game_guide_screen(), text: guide.screen },
  ]);
</script>

<dl class="guide-roles">
  {#each roles as role (role.label)}
    <div class="guide-roles__row">
      <dt>{role.label}</dt>
      <dd><RuleText text={role.text} /></dd>
    </div>
  {/each}
</dl>

<style>
  .guide-roles {
    display: grid;
    gap: var(--space-3);
    margin: 0;
  }

  .guide-roles__row {
    display: grid;
    gap: var(--space-1);
  }

  dt {
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    font-weight: var(--font-weight-semibold);
    color: var(--color-foreground);
  }

  dd {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  /* Two columns of label and text once there is room, so four short lines read as a table. */
  @media (min-width: 640px) {
    .guide-roles__row {
      grid-template-columns: 9rem minmax(0, 1fr);
      gap: var(--space-4);
    }
  }
</style>
