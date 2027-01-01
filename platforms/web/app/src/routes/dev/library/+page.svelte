<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { page } from "$app/state";
  import type { Pack } from "@partyround/protocol-library";
  import { GameModeId } from "@partyround/schema";
  import {
    editorDraft,
    FIXTURE_PACK_LIST,
    PACK_LIST_STATES,
  } from "$lib/modules/dev-preview";
  import {
    gameLabel,
    LibraryView,
    NewPackChooser,
    PackPicker,
    PackPreviewSheet,
    ReadyPackRows,
    packSizeLabel,
    PackEditorScreen,
    } from "$lib/modules/library";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  // /dev/library?state=loading|error|empty|filled|many previews the packs list, and with
  // &view=new the New pack game chooser, &view=picker the room's
  // pack row, &view=ready a host's ready packs (&open=1 with the quiz pack's preview open);
  // /dev/library?game=quiz|who-am-i|board&fill=blank|filled previews that game's editor.

  const params = $derived(page.url.searchParams);
  const gameId = $derived(GameModeId.literals.find((id) => id === params.get("game")));
  const filled = $derived(params.get("fill") === "filled");
  const listState = $derived(params.get("state") ?? "filled");
  const packs = $derived(PACK_LIST_STATES[listState] ?? PACK_LIST_STATES.filled);
  const view = $derived(params.get("view"));
  const quizPacks = FIXTURE_PACK_LIST.filter((pack) => pack.gameId === "quiz");
  let previewing = $state<Pack | null>(null);
  $effect(() => {
    previewing = params.get("open") === "1" ? (quizPacks[0] ?? null) : null;
  });
  const sizeOf = (pack: Pack) => {
    const count = "questions" in pack.content ? pack.content.questions.length : 0;
    return packSizeLabel(count, "questions");
  };
</script>

<svelte:head>
  <title>Library preview · {gameId ?? listState}</title>
</svelte:head>

<div class="preview-shell">
  {#if gameId}
    <AppPage>
      <AppPageHeader
        eyebrow={m.library_eyebrow()}
        title={filled
          ? editorDraft(gameId, true).title
          : m.library_new_pack_for({ game: gameLabel(gameId) })}
        backHref="/dev/library"
        backLabel={m.library_back()}
      />
      {#key `${gameId}-${filled}`}
        <PackEditorScreen initial={editorDraft(gameId, filled)} />
      {/key}
    </AppPage>
  {:else if view === "new"}
    <AppPage>
      <AppPageHeader
        eyebrow={m.library_eyebrow()}
        title={m.library_new_pack()}
        backHref="/dev/library"
        backLabel={m.library_back()}
      />
      <NewPackChooser />
    </AppPage>
  {:else if view === "picker"}
    <AppPage>
      <Section title={m.room_pack_label()}>
        <PackPicker gameId="board" {packs} busy={false} onLoad={() => {}} onRetry={() => {}} />
      </Section>
    </AppPage>
  {:else if view === "ready"}
    <AppPage>
      <Section title={m.ready_packs_title()} description={m.ready_packs_description()}>
        <ReadyPackRows
          packs={quizPacks}
          {sizeOf}
          busy={false}
          onPreview={(pack) => (previewing = pack)}
          onPlay={() => {}}
        />
      </Section>
      <PackPreviewSheet
        pack={previewing}
        size={previewing ? sizeOf(previewing) : ""}
        busy={false}
        onPlay={() => {}}
        onClose={() => (previewing = null)}
      />
    </AppPage>
  {:else}
    <LibraryView {packs} filter={undefined} onFilter={() => {}} onRetry={() => {}} />
  {/if}
</div>

<style>
  .preview-shell {
    min-height: 100dvh;
    background: var(--color-background);
    color: var(--color-foreground);
  }
</style>
