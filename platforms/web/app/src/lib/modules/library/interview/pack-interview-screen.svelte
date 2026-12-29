<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { Exit, Result } from "effect";
  import { ArrowLeft, PenLine, RotateCcw } from "@lucide/svelte";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    initialInterview,
    interviewTurnAtom,
    packInterviewAtom,
    PACKS_KEY,
    revised,
  } from "@partyround/client-session";
  import type { Locale } from "@partyround/protocol-http";
  import { INTERVIEW_LIMITS, type PackDraft } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import IssueList from "../editor/issue-list.svelte";
  import PackEditorScreen from "../editor/pack-editor-screen.svelte";
  import { checkDraft, emptyDraft, type EditorDraft } from "../pack-draft";
  import type { FieldIssue } from "../pack-issues";
  import InterviewChat from "./interview-chat.svelte";
  import { interviewFailure, type InterviewFailure } from "./interview-failure";
  import PlanView from "./plan-view.svelte";

  type Props = { gameId: GameModeId; locale: Locale };

  let { gameId, locale }: Props = $props();

  const registry = getAtomRegistry();
  // The page keys this screen by game, so the atoms below never change under it.
  const conversation = packInterviewAtom(untrack(() => gameId));
  const interview = fromAtom(conversation);
  const turn = useAtomAction(interviewTurnAtom(untrack(() => gameId)));
  const createPack = useAtomAction(createPackAtom);

  let mode = $state<"chat" | "edit">("chat");
  let failure = $state<InterviewFailure | undefined>();
  // Marks the plan as changed by the last turn, so a revision is noticed.
  let updated = $state(false);
  let handDraft: EditorDraft | undefined;
  let handIssues = $state<ReadonlyArray<FieldIssue>>([]);

  const plan = $derived(interview.current.plan);

  const PROGRESS_STEPS = {
    quiz: [
      m.library_interview_step_quiz_1,
      m.library_interview_step_quiz_2,
      m.library_interview_step_quiz_3,
    ],
    "who-am-i": [
      m.library_interview_step_who_am_i_1,
      m.library_interview_step_who_am_i_2,
      m.library_interview_step_who_am_i_3,
    ],
    signal: [
      m.library_interview_step_signal_1,
      m.library_interview_step_signal_2,
      m.library_interview_step_signal_3,
    ],
  } as const satisfies Record<GameModeId, ReadonlyArray<() => string>>;

  const progressSteps = $derived([
    ...PROGRESS_STEPS[gameId].map((step) => step()),
    m.library_interview_step_assemble(),
  ]);
  // Below this width the plan sits under the chat, out of sight when it arrives.
  const STACKED_LAYOUT = "(max-width: 959px)";
  let planSection: HTMLElement | undefined = $state();

  async function showPlan() {
    if (!window.matchMedia(STACKED_LAYOUT).matches) return;
    await tick();
    planSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function ask(text?: string) {
    failure = undefined;
    const hadPlan = plan !== undefined;
    const exit = await turn.trigger(text === undefined ? { locale } : { locale, text });
    if (Exit.isFailure(exit)) {
      failure = interviewFailure(exit.cause);
      return;
    }
    updated = exit.value._tag === "Plan" && hadPlan;
    if (exit.value._tag === "Plan") await showPlan();
  }

  onMount(() => {
    if (interview.current.messages.length === 0) void ask();
  });

  async function save(draft: PackDraft) {
    const payload = { ...draft, source: "ai" as const };
    const exit = await createPack.trigger({ payload, reactivityKeys: [PACKS_KEY] });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    toast.success(m.library_saved());
    forget();
    await goto(`/app/library/${exit.value.id}`, { replaceState: true });
  }

  function forget() {
    registry.set(conversation, initialInterview);
  }

  function startOver() {
    if (!window.confirm(m.library_interview_restart_confirm())) return;
    forget();
    updated = false;
    void ask();
  }

  function editByHand() {
    handDraft = undefined;
    handIssues = [];
    mode = "edit";
  }

  // Hand edits become the plan the next turn revises, once they pass the game's rules.
  function backToChat() {
    if (handDraft !== undefined) {
      const checked = checkDraft(handDraft);
      if (Result.isFailure(checked)) {
        handIssues = checked.failure;
        return;
      }
      registry.set(conversation, revised(registry.get(conversation), checked.success));
    }
    mode = "chat";
  }

  const editorDraft = (): EditorDraft =>
    plan === undefined
      ? emptyDraft(gameId, locale)
      : { ...plan, content: JSON.parse(JSON.stringify(plan.content)) };
</script>

{#if mode === "edit"}
  <div class="interview__edit">
    <div class="interview__edit-bar">
      <Button variant="ghost" size="sm" onclick={backToChat}>
        <ArrowLeft aria-hidden="true" />
        {m.library_plan_back()}
      </Button>
    </div>
    <IssueList issues={handIssues} />
    <PackEditorScreen
      initial={editorDraft()}
      source="ai"
      onDraftChange={(draft) => (handDraft = draft)}
      onSaved={forget}
    />
  </div>
{:else}
  <div class="interview">
    <section class="interview__chat">
      <header class="interview__chat-head">
        <p class="interview__opening">{m.library_interview_opening()}</p>
        {#if interview.current.messages.length > 1}
          <Button variant="ghost" size="sm" onclick={startOver} disabled={turn.isRunning}>
            <RotateCcw aria-hidden="true" />
            {m.library_interview_restart()}
          </Button>
        {/if}
      </header>
      <InterviewChat
        messages={interview.current.messages}
        choices={interview.current.choices}
        thinking={turn.isRunning}
        {progressSteps}
        {failure}
        maxLength={INTERVIEW_LIMITS.textMax}
        onSend={(text) => void ask(text)}
        onRetry={() => void ask()}
        onWriteByHand={editByHand}
      />
    </section>

    <section
      class={["interview__plan", plan === undefined && "is-empty"]}
      aria-live="polite"
      bind:this={planSection}
    >
      {#if plan}
        <PlanView {plan} {updated}>
          {#snippet actions()}
            <Button variant="outline" size="lg" onclick={editByHand} disabled={turn.isRunning}>
              <PenLine aria-hidden="true" />
              {m.library_plan_edit()}
            </Button>
            <Button
              size="lg"
              onclick={() => save(plan)}
              disabled={turn.isRunning || createPack.isRunning}
            >
              {createPack.isRunning ? m.library_saving() : m.library_plan_save()}
            </Button>
          {/snippet}
        </PlanView>
      {:else}
        <p class="interview__waiting">{m.library_plan_waiting()}</p>
      {/if}
    </section>
  </div>
{/if}

<style>
  .interview {
    display: grid;
    gap: var(--space-6);
    align-items: start;
  }

  .interview__chat {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: var(--space-3);
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .interview__chat-head {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
  }

  .interview__opening {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .interview__plan {
    scroll-margin-top: var(--space-4);
  }

  .interview__waiting {
    display: grid;
    place-content: center;
    box-sizing: border-box;
    height: 100%;
    margin: 0;
    padding: var(--space-6) var(--space-4);
    color: var(--color-foreground-muted);
    text-align: center;
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--card-radius);
  }

  .interview__edit {
    display: grid;
    gap: var(--space-3);
  }

  .interview__edit-bar {
    display: flex;
  }

  /* Side by side, the chat stays in view while the plan scrolls. */
  @media (min-width: 960px) {
    .interview {
      grid-template-columns: minmax(20rem, 2fr) 3fr;
    }

    /* Until the plan arrives, its frame matches the chat beside it. */
    .interview__plan.is-empty {
      align-self: stretch;
    }

    .interview__chat {
      position: sticky;
      top: var(--space-6);
      max-height: calc(100dvh - var(--space-12));
    }
  }
</style>
