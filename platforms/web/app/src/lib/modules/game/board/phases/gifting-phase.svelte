<script lang="ts">
  import { boardActions, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { giftName } from "../name";
  import PhaseFrame from "../parts/phase-frame.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Gifting" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  const title = $derived(
    model.chooser.isYou
      ? m.game_board_gift_you({ gift: giftName() })
      : m.game_board_gift_title({ gift: giftName(), name: model.chooser.name }),
  );

  function giftTo(playerId: string) {
    haptic("commit");
    onAction(boardActions.gift(playerId));
  }
</script>

<PhaseFrame
  {title}
  detail={m.game_board_gift_copy({ theme: model.intro.theme, value: model.intro.value })}
  isHost={model.role === "host"}
  scores={model.scores}
>
  {#if model.canGift}
    <div class="recipients">
      {#each model.recipients as person (person.id)}
        <Button size="lg" variant="outline" disabled={isSending} onclick={() => giftTo(person.id)}>
          {person.name}
        </Button>
      {/each}
    </div>
  {/if}
</PhaseFrame>

<style>
  .recipients {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: var(--space-2);
  }
</style>
