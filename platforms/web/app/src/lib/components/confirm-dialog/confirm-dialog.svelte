<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import * as m from "$lib/paraglide/messages";
  import type { ConfirmPrompt, ConfirmText } from "./confirm-prompt.svelte";

  type Props = {
    prompt: ConfirmPrompt;
  };

  let { prompt }: Props = $props();

  // The last question stays on screen while the dialog closes, so its words don't vanish first.
  let shown = $state<ConfirmText | null>(null);
  $effect(() => {
    if (prompt.pending !== null) shown = prompt.pending.text;
  });

  function changeOpen(open: boolean) {
    if (!open) prompt.answer(false);
  }
</script>

<!-- The app's confirmation: the question, what it costs, Cancel and the step itself. Dismissing
     it (Escape, a tap outside, the close button) is Cancel. -->
<Dialog.Root open={prompt.pending !== null} onOpenChange={changeOpen}>
  <Dialog.Content size="sm" closeLabel={m.ui_close()}>
    {#if shown !== null}
      <Dialog.Header>
        <Dialog.Title>{shown.title}</Dialog.Title>
        <Dialog.Description>{shown.message}</Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Button variant="ghost" onclick={() => prompt.answer(false)}>{m.ui_cancel()}</Button>
        <Button variant="destructive" onclick={() => prompt.answer(true)}>{shown.action}</Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>
