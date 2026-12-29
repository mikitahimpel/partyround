<script lang="ts" module>
  export type PackView = "editor" | "questions";
</script>

<script lang="ts">
  import type { Pack } from "@partyround/protocol-library";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import PackEditorScreen from "../editor/pack-editor-screen.svelte";
  import { draftOf } from "../pack-draft";
  import PackQuestions from "./pack-questions.svelte";

  type Props = {
    pack: Pack;
    view: PackView;
    onViewChange: (view: PackView) => void;
  };

  let { pack, view, onViewChange }: Props = $props();

  const questions = $derived("questions" in pack.content ? pack.content.questions : null);
  const showQuestions = $derived(questions !== null && view === "questions");
  const options = [
    { value: "editor", label: m.library_view_editor() },
    { value: "questions", label: m.library_view_questions() },
  ];

  function change(next: string) {
    onViewChange(next === "questions" ? "questions" : "editor");
  }
</script>

<div class="pack-screen">
  {#if questions}
    <SegmentedControl
      {options}
      value={showQuestions ? "questions" : "editor"}
      label={m.library_view_label()}
      width="fill"
      class="pack-screen__switch"
      onValueChange={change}
    />
  {/if}
  <!-- The editor stays mounted while the questions show, so unsaved edits survive the switch. -->
  <div hidden={showQuestions}>
    <PackEditorScreen initial={draftOf(pack)} {pack} />
  </div>
  {#if questions && showQuestions}
    <PackQuestions {questions} />
  {/if}
</div>

<style>
  .pack-screen {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  @media (min-width: 40rem) {
    :global(.pack-screen__switch) {
      justify-self: start;
      min-inline-size: 18rem;
    }
  }
</style>
