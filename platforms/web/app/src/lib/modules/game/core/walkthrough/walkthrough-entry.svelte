<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import BookOpenCheck from "@lucide/svelte/icons/book-open-check";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** How many questions the game showed. */
    count: number;
    /** Opens the sheet on arrival; /dev previews show it this way. */
    initiallyOpen?: boolean;
    /** Every question from the first, as the sheet lists them. */
    children: Snippet;
  };

  let { count, initiallyOpen = false, children }: Props = $props();

  let open = $state(untrack(() => initiallyOpen));
</script>

<!-- The end of a game goes back through every question: everyone reads it on their own phone,
     while the host steps the TV through it. -->
<Section
  title={m.game_walkthrough_title()}
  description={m.game_walkthrough_count({ count })}
  level={2}
>
  {#snippet media()}
    <BookOpenCheck aria-hidden="true" />
  {/snippet}
  {#snippet actions()}
    <Button variant="secondary" onclick={() => (open = true)}>
      {m.game_walkthrough_open()}
    </Button>
  {/snippet}
  <p class="walkthrough-entry__copy">{m.game_walkthrough_copy()}</p>
</Section>

<Dialog.Root bind:open>
  <Dialog.Content size="md" closeLabel={m.ui_close()} class="walkthrough">
    <Dialog.Header>
      <Dialog.Title>{m.game_walkthrough_title()}</Dialog.Title>
      <Dialog.Description>{m.game_walkthrough_count({ count })}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body class="walkthrough__body">
      {@render children()}
    </Dialog.Body>
  </Dialog.Content>
</Dialog.Root>

<style>
  .walkthrough-entry__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  /* A sheet of one fixed height on a phone, whatever the number of questions. */
  @media (max-width: 767px) {
    :global(.ui-dialog.walkthrough) {
      height: 88svh;
    }
  }

  /* Each question is a group of its own, told apart by rhythm: no card inside the sheet. */
  :global(.ui-dialog-body.walkthrough__body) {
    gap: var(--space-10);
  }
</style>
