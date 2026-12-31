<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { guideFor, rulebookFor } from "@partyround/games";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import GuideRoles from "./guide-roles.svelte";
  import RuleSections from "./rule-sections.svelte";

  type Props = {
    gameId: GameModeId;
    /** The trigger's look; the lobby card uses a quiet one beside its other actions. */
    variant?: "secondary" | "ghost" | "outline";
  };

  let { gameId, variant = "secondary" }: Props = $props();

  const guide = $derived(guideFor(gameId, getLocale()));
  const players = $derived(rulebookFor(gameId).players);
</script>

<Dialog.Root>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} {variant} size="sm">{m.game_guide_full_rules()}</Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content size="lg" closeLabel={m.game_guide_close()}>
    <Dialog.Header>
      <Dialog.Title>{m.game_guide_rules_title({ game: guide.title })}</Dialog.Title>
      <Dialog.Description>
        {guide.summary}
        {m.game_guide_player_range({ min: players.min, max: players.max })}.
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      <div class="rules-dialog">
        <GuideRoles {guide} />
        <RuleSections sections={guide.rules} />
      </div>
    </Dialog.Body>
  </Dialog.Content>
</Dialog.Root>

<style>
  .rules-dialog {
    display: grid;
    gap: var(--space-6);
  }
</style>
