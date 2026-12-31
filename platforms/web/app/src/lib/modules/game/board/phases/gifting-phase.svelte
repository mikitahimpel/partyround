<script lang="ts">
  import { boardActions, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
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
  <!-- The players who can take it, as a labelled list: each a row with its own Give, its name
       on the card title's edge (the card has no media column for an avatar to sit in). -->
  {#if model.canGift}
    <section class="recipients" aria-labelledby="gift-pick">
      <h3 class="recipients__label" id="gift-pick">{m.game_board_gift_pick()}</h3>
      <RowList compact>
        {#each model.recipients as person (person.id)}
          <Row title={person.name}>
            {#snippet trailing()}
              <Button size="sm" disabled={isSending} onclick={() => giftTo(person.id)}>
                {m.game_board_gift_give()}
              </Button>
            {/snippet}
          </Row>
        {/each}
      </RowList>
    </section>
  {/if}
</PhaseFrame>

<style>
  .recipients {
    display: grid;
    gap: var(--space-1);
  }

  .recipients__label {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }
</style>
