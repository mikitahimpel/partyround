<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { Exit, Result } from "effect";
  import { useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    deletePackAtom,
    duplicatePackAtom,
    generatePackAtom,
    PACKS_KEY,
    updatePackAtom,
  } from "@partyround/client-session";
  import type { AuthoredPackSource, Pack } from "@partyround/protocol-library";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { checkDraft, exportFile, importFile, type EditorDraft, type FieldIssue } from "../pack-draft";
  import { boardSizeOf, type EditableBoardSet } from "./board-set";
  import PackEditor from "./pack-editor.svelte";

  type Props = {
    initial: EditorDraft;
    pack?: Pack;
    // A new pack written with the AI is saved as such, and the chat replaces the topic box.
    source?: AuthoredPackSource;
    onDraftChange?: (draft: EditorDraft) => void;
    onSaved?: () => void;
  };

  let { initial, pack, source, onDraftChange, onSaved }: Props = $props();

  let draft = $state<EditorDraft>(untrack(() => initial));
  let version = $state(0);
  let issues = $state<ReadonlyArray<FieldIssue>>([]);

  const createPack = useAtomAction(createPackAtom);
  const updatePack = useAtomAction(updatePackAtom);
  const deletePack = useAtomAction(deletePackAtom);
  const duplicatePack = useAtomAction(duplicatePackAtom);
  const generatePack = useAtomAction(generatePackAtom);

  $effect(() => onDraftChange?.($state.snapshot(draft) as EditorDraft));

  const saving = $derived(createPack.isRunning || updatePack.isRunning);
  // A built-in pack stays as the game ships it: saving makes the account's own copy instead.
  const owned = $derived(pack !== undefined && pack.source !== "built-in" ? pack : undefined);
  const reactivityKeys = [PACKS_KEY];

  function replaceContent(next: EditorDraft) {
    draft = next;
    version += 1;
    issues = [];
  }

  function failWith(cause: Parameters<typeof causeMessage>[0]) {
    toast.error(causeMessage(cause, m.library_request_failed()));
  }

  async function save() {
    const checked = checkDraft($state.snapshot(draft) as EditorDraft);
    if (Result.isFailure(checked)) {
      issues = checked.failure;
      return;
    }
    issues = [];
    const exit = owned
      ? await updatePack.trigger({ params: { id: owned.id }, payload: checked.success, reactivityKeys })
      : await createPack.trigger({ payload: { ...checked.success, ...(source ? { source } : {}) }, reactivityKeys });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    toast.success(pack && !owned ? m.library_saved_copy() : m.library_saved());
    onSaved?.();
    if (!owned) await goto(`/app/library/${exit.value.id}`, { replaceState: !pack });
  }

  // A board generated in the editor keeps the size the author set.
  const boardShapeOf = (current: EditorDraft) =>
    current.gameId === "board"
      ? { board: boardSizeOf((current.content as { set: EditableBoardSet }).set) }
      : {};

  async function generate(topic: string, size: number | undefined) {
    const payload = {
      gameId: draft.gameId,
      topic,
      language: draft.language,
      ...(size ? { size } : {}),
      ...boardShapeOf(draft),
    };
    const exit = await generatePack.trigger({ payload });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    const content = JSON.parse(JSON.stringify(exit.value.content));
    const title = draft.title.trim() === "" ? topic : draft.title;
    replaceContent({ ...draft, title, content });
    toast.success(m.library_generated());
  }

  function importText(text: string) {
    const imported = importFile(text);
    if (Result.isFailure(imported)) {
      issues = imported.failure;
      return;
    }
    if (imported.success.gameId !== draft.gameId) {
      issues = [{ path: [], message: m.library_import_wrong_game() }];
      return;
    }
    replaceContent(imported.success);
  }

  function exportJson() {
    const checked = checkDraft($state.snapshot(draft) as EditorDraft);
    if (Result.isFailure(checked)) {
      issues = checked.failure;
      return;
    }
    const blob = new Blob([exportFile(checked.success)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${draft.title.trim() || "pack"}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function duplicate() {
    if (!pack) return;
    const exit = await duplicatePack.trigger({ params: { id: pack.id }, reactivityKeys });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    await goto(`/app/library/${exit.value.id}`);
  }

  async function remove() {
    if (!pack || !window.confirm(m.library_delete_confirm({ title: pack.title }))) return;
    const exit = await deletePack.trigger({ params: { id: pack.id }, reactivityKeys });
    if (Exit.isFailure(exit)) return failWith(exit.cause);
    await goto("/app/library", { replaceState: true });
  }
</script>

<PackEditor
  bind:draft
  {version}
  {issues}
  {saving}
  generating={generatePack.isRunning}
  isNew={pack === undefined}
  onSave={save}
  onGenerate={source === "ai" ? undefined : generate}
  onImport={importText}
  onExport={exportJson}
  onDuplicate={pack ? duplicate : undefined}
  onDelete={owned ? remove : undefined}
/>
