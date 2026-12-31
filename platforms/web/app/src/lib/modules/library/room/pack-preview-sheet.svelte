<script lang="ts">
  import type { Pack } from "@partyround/protocol-library";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import * as m from "$lib/paraglide/messages";
  import PackQuestions from "../questions/pack-questions.svelte";
  import { previewQuestionsOf } from "./ready-packs";

  type Props = {
    /** The pack to show; the sheet is closed while it is null. */
    pack: Pack | null;
    /** The pack's size in the page's language ("12 questions"). */
    size: string;
    busy: boolean;
    onPlay: (pack: Pack) => void;
    onClose: () => void;
  };

  let { pack, size, busy, onPlay, onClose }: Props = $props();

  function changeOpen(open: boolean) {
    if (!open) onClose();
  }
</script>

<!-- A spoiler-free look inside a pack that ends in a decision: Play sits on the title's line,
     beside the close; the header stays while the questions scroll under it. -->
<Dialog.Root open={pack !== null} onOpenChange={changeOpen}>
  <Dialog.Content size="lg" closeLabel={m.ui_close()}>
    {#if pack}
      <Dialog.Header>
        <div class="preview__title-row">
          <Dialog.Title>{pack.title}</Dialog.Title>
          <Button size="sm" disabled={busy} onclick={() => onPlay(pack)}>
            {m.ready_packs_play()}
          </Button>
        </div>
        <Dialog.Description>{m.ready_packs_preview_subtitle({ size })}</Dialog.Description>
      </Dialog.Header>
      <Dialog.Body>
        <PackQuestions questions={previewQuestionsOf(pack)} surface="sheet" />
      </Dialog.Body>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  .preview__title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-width: 0;
  }
</style>
