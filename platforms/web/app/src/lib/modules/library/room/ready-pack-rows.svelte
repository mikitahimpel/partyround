<script lang="ts">
  import Eye from "@lucide/svelte/icons/eye";
  import type { Pack } from "@partyround/protocol-library";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import * as m from "$lib/paraglide/messages";
  import { previewQuestionsOf } from "./ready-packs";

  type Props = {
    packs: ReadonlyArray<Pack>;
    /** A pack's size in the page's language ("12 questions"). */
    sizeOf: (pack: Pack) => string;
    busy: boolean;
    onPreview: (pack: Pack) => void;
    onPlay: (pack: Pack) => void;
  };

  let { packs, sizeOf, busy, onPreview, onPlay }: Props = $props();
</script>

<!-- Packs are rows like every list in a card: the name and its size, then a quiet look inside
     and Play together on the trailing edge. -->
<RowList>
  {#each packs as pack (pack.id)}
    <Row title={pack.title}>
      {#snippet detail()}
        {sizeOf(pack)} · {pack.language.toUpperCase()}
        {#if pack.source === "built-in"}· {m.library_source_built_in()}{/if}
      {/snippet}
      {#snippet trailing()}
        {#if previewQuestionsOf(pack).length > 0}
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label={m.ready_packs_preview()}
            title={m.ready_packs_preview()}
            onclick={() => onPreview(pack)}
          >
            <Eye />
          </Button>
        {/if}
        <Button size="sm" disabled={busy} onclick={() => onPlay(pack)}>
          {m.ready_packs_play()}
        </Button>
      {/snippet}
    </Row>
  {/each}
</RowList>
