<script lang="ts">
  import { untrack } from "svelte";
  import { Copy, Download, Ellipsis, Trash2, Upload } from "@lucide/svelte";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@partyround/ui/menu";
  import { Section } from "@partyround/ui/section";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import type { GameModeId } from "@partyround/schema";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
  import type { EditorDraft, FieldIssue } from "../pack-draft";
  import BoardFields from "./board-fields.svelte";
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

  const FORM_ID = "pack-editor";
  const TITLE_ID = "pack-title";

  // The title's problem shows on its field; the rest are listed under the content.
  const isTitleIssue = (issue: FieldIssue) => issue.path.length === 1 && issue.path[0] === "title";
  const titleError = $derived(issues.find(isTitleIssue)?.message);
  const listedIssues = $derived(issues.filter((issue) => !isTitleIssue(issue)));

  let issueAnchor = $state<HTMLElement | null>(null);

  // A save that fails takes the host to its first problem: the title field, or the list.
  $effect(() => {
    if (issues.length === 0) return;
    if (titleError !== undefined) {
      untrack(() => document.getElementById(TITLE_ID)?.focus());
      return;
    }
    untrack(() => issueAnchor?.scrollIntoView?.({ block: "center", behavior: "smooth" }));
  });

  const languages: ReadonlyArray<SegmentedOption> = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];

  const CONTENT_TITLES: Record<GameModeId, () => string> = {
    quiz: m.library_section_content_quiz,
    "who-am-i": m.library_section_content_who_am_i,
    board: m.library_section_content_board,
  };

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

<!-- The generator is its own form and forms cannot nest, so the pack's form holds only its
     details; the save button joins it through the form id. The content is bound to `draft`. -->
<div class="editor">
  <div class="editor__aside">
  <form id={FORM_ID} class="editor__form" onsubmit={submit}>
    <Section title={m.library_section_details()}>
      {#snippet media()}<Mark name={draft.gameId} size="var(--space-8)" />{/snippet}
      <Field id={TITLE_ID} label={m.library_pack_title_label()} error={titleError}>
        {#snippet children(attributes)}
          <Input
            {...attributes}
            bind:value={draft.title}
            placeholder={m.library_pack_title_placeholder()}
          />
        {/snippet}
      </Field>
      <Field id="pack-language" label={m.library_pack_language_label()} kind="group">
        {#snippet children()}
          <SegmentedControl
            options={languages}
            value={draft.language}
            width="fill"
            label={m.library_pack_language_label()}
            onValueChange={setLanguage}
          />
        {/snippet}
      </Field>
    </Section>
  </form>

  {#if onGenerate}
    <GeneratePanel gameId={draft.gameId} busy={generating} {onGenerate} />
  {/if}
  </div>

  {#key version}
    <div class="editor__content">
      {#if draft.gameId === "quiz"}
        <QuizFields bind:content={draft.content as never} />
      {:else}
        <Section title={CONTENT_TITLES[draft.gameId]()}>
          {#if draft.gameId === "who-am-i"}
            <RolesFields bind:content={draft.content as never} />
          {:else}
            <BoardFields bind:content={draft.content as never} />
          {/if}
        </Section>
      {/if}
    </div>
  {/key}

  <div class="editor__issues" bind:this={issueAnchor}><IssueList issues={listedIssues} /></div>

  <!-- Save is the editor's one main step; the file and copy actions wait in "…" beside it. -->
  <ActionBar label={m.library_actions_label()}>
    {#snippet secondary()}
      <DropdownMenu>
        <DropdownMenuTrigger>
          {#snippet child({ props })}
            <Button {...props} variant="secondary" aria-label={m.library_actions_label()}>
              <Ellipsis aria-hidden="true" />
            </Button>
          {/snippet}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuItem onSelect={() => fileInput?.click()}>
            <Upload aria-hidden="true" />
            {m.library_import_json()}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onExport}>
            <Download aria-hidden="true" />
            {m.library_export_json()}
          </DropdownMenuItem>
          {#if onDuplicate}
            <DropdownMenuItem onSelect={onDuplicate}>
              <Copy aria-hidden="true" />
              {m.library_duplicate()}
            </DropdownMenuItem>
          {/if}
          {#if onDelete}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 aria-hidden="true" />
              {m.library_delete()}
            </DropdownMenuItem>
          {/if}
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        bind:this={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onchange={readFile}
      />
    {/snippet}
    <Button type="submit" form={FORM_ID} disabled={saving}>
      {saving ? m.library_saving() : isNew ? m.library_create() : m.library_save()}
    </Button>
  </ActionBar>
</div>

<style>
  .editor,
  .editor__aside,
  .editor__form {
    display: grid;
    align-content: start;
    gap: var(--page-gap);
    min-width: 0;
  }

  /* A wide screen puts the pack's details and the generator in a column beside the questions,
     held in view while the questions scroll; the issues and the bar run under both. */
  @media (min-width: 1024px) {
    .editor {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
      align-items: start;
    }

    .editor__aside {
      position: sticky;
      top: calc(var(--app-header-height) + var(--page-gap));
    }

    /* On a wide screen the bar's slot takes no box, so the bar itself is the grid's item. */
    .editor__issues,
    .editor :global([data-slot="action-bar"]) {
      grid-column: 1 / -1;
    }
  }

  .editor__content {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }
</style>
