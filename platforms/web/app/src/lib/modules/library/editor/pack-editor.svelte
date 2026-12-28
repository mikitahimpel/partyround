<script lang="ts">
  import { Copy, Download, Trash2, Upload } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { gameLabel } from "../game-art";
  import type { EditorDraft, FieldIssue } from "../pack-draft";
  import DeckFields from "./deck-fields.svelte";
  import GeneratePanel from "./generate-panel.svelte";
  import IssueList from "./issue-list.svelte";
  import QuizFields from "./quiz-fields.svelte";
  import RolesFields from "./roles-fields.svelte";

  type Props = {
    draft: EditorDraft;
    // Bumped when generation or an import replaces the content, so the fields start afresh.
    version: number;
    issues: ReadonlyArray<FieldIssue>;
    saving: boolean;
    generating: boolean;
    isNew: boolean;
    onSave: () => void;
    onGenerate?: (topic: string, size: number | undefined) => void;
    onImport: (text: string) => void;
    onExport: () => void;
    onDuplicate?: () => void;
    onDelete?: () => void;
  };

  let {
    draft = $bindable(),
    version,
    issues,
    saving,
    generating,
    isNew,
    onSave,
    onGenerate,
    onImport,
    onExport,
    onDuplicate,
    onDelete,
  }: Props = $props();

  const languages: ReadonlyArray<SegmentedOption> = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];

  let fileInput: HTMLInputElement | undefined = $state();

  async function readFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    if (file) onImport(await file.text());
    event.currentTarget.value = "";
  }

  function setLanguage(value: string) {
    if (value === "en" || value === "ru") draft.language = value;
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSave();
  }
</script>

<form class="editor" onsubmit={submit}>
  <section class="editor__card editor__meta">
    <GameProp gameId={draft.gameId} />
    <div class="editor__fields">
      <span class="editor__eyebrow">{gameLabel(draft.gameId)}</span>
      <div class="editor__field">
        <Label for="pack-title">{m.library_pack_title_label()}</Label>
        <Input id="pack-title" bind:value={draft.title} placeholder={m.library_pack_title_placeholder()} />
      </div>
      <div class="editor__field">
        <span class="editor__label">{m.library_pack_language_label()}</span>
        <SegmentedControl
          options={languages}
          value={draft.language}
          size="sm"
          label={m.library_pack_language_label()}
          onValueChange={setLanguage}
        />
      </div>
    </div>
  </section>

  {#if onGenerate}
    <GeneratePanel gameId={draft.gameId} busy={generating} {onGenerate} />
  {/if}

  {#key version}
    <section class="editor__content">
      {#if draft.gameId === "quiz"}
        <QuizFields bind:content={draft.content as never} />
      {:else if draft.gameId === "who-am-i"}
        <RolesFields bind:content={draft.content as never} />
      {:else}
        <DeckFields bind:content={draft.content as never} language={draft.language} />
      {/if}
    </section>
  {/key}

  <IssueList {issues} />

  <footer class="editor__actions">
    <div class="editor__secondary">
      <Button variant="ghost" size="sm" onclick={() => fileInput?.click()}>
        <Upload aria-hidden="true" />
        {m.library_import_json()}
      </Button>
      <Button variant="ghost" size="sm" onclick={onExport}>
        <Download aria-hidden="true" />
        {m.library_export_json()}
      </Button>
      {#if onDuplicate}
        <Button variant="ghost" size="sm" onclick={onDuplicate}>
          <Copy aria-hidden="true" />
          {m.library_duplicate()}
        </Button>
      {/if}
      {#if onDelete}
        <Button variant="ghost" size="sm" class="editor__delete" onclick={onDelete}>
          <Trash2 aria-hidden="true" />
          {m.library_delete()}
        </Button>
      {/if}
      <input
        bind:this={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onchange={readFile}
      />
    </div>
    <Button type="submit" size="lg" disabled={saving}>
      {saving ? m.library_saving() : isNew ? m.library_create() : m.library_save()}
    </Button>
  </footer>
</form>

<style>
  .editor {
    display: grid;
    gap: var(--space-4);
  }

  .editor__card {
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .editor__meta {
    display: flex;
    gap: var(--space-4);
    align-items: flex-start;
  }

  .editor__fields {
    display: grid;
    flex: 1;
    gap: var(--space-3);
    min-width: 0;
  }

  .editor__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .editor__field {
    display: grid;
    gap: var(--space-2);
  }

  .editor__label {
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .editor__content {
    display: grid;
    gap: var(--space-3);
  }

  .editor__actions {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) 0;
    background: var(--color-background);
    border-top: 1px solid var(--color-border);
  }

  .editor__secondary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .editor :global(.editor__delete) {
    color: var(--color-destructive);
  }
</style>
