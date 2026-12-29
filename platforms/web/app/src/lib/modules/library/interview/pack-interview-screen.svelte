<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { Exit, Result } from "effect";
  import { ArrowLeft, PenLine, RotateCcw } from "@lucide/svelte";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    initialInterview,
    interviewBriefAtom,
    interviewTurnAtom,
    packInterviewAtom,
    PACKS_KEY,
    planExpandedAtom,
    revised,
    WRITING_STEP_COUNT,
    writingProgressAtom,
  } from "@partyround/client-session";
  import type { Locale } from "@partyround/protocol-http";
  import { INTERVIEW_LIMITS, type PackDraft } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { AppPageHeader } from "$lib/components/layout";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import IssueList from "../editor/issue-list.svelte";
  import PackEditorScreen from "../editor/pack-editor-screen.svelte";
  import { checkDraft, emptyDraft, type EditorDraft } from "../pack-draft";
  import type { FieldIssue } from "../pack-issues";
  import BriefPanel from "./brief-panel.svelte";
  import { valueLabel } from "./brief-labels";
  import BriefStrip from "./brief-strip.svelte";
  import InterviewChat from "./interview-chat.svelte";
  import { interviewFailure, type InterviewFailure } from "./interview-failure";
  import PlanView from "./plan-view.svelte";

  type Props = {
    gameId: GameModeId;
    locale: Locale;
    title: string;
    backHref: string;
    backLabel: string;
  };

  let { gameId, locale, title, backHref, backLabel }: Props = $props();

  const registry = getAtomRegistry();
  // The page keys this screen by game, so the atoms below never change under it.
  const game = untrack(() => gameId);
  const conversation = packInterviewAtom(game);
  const interview = fromAtom(conversation);
  const brief = fromAtom(interviewBriefAtom(game));
  const progress = fromAtom(writingProgressAtom(game));
  const turn = useAtomAction(interviewTurnAtom(game));
  const createPack = useAtomAction(createPackAtom);

  let mode = $state<"chat" | "edit">("chat");
  let failure = $state<InterviewFailure | undefined>();
  // Marks the plan as changed by the last turn, so a revision is noticed.
  let updated = $state(false);
  let handDraft: EditorDraft | undefined;
  let handIssues = $state<ReadonlyArray<FieldIssue>>([]);

  const plan = $derived(interview.current.plan);
  // The brief's chips, in the page's language.
  const settledLabels = $derived(brief.current.settled.map((value) => valueLabel(value, game)));

  // Three steps of the game's own, then putting the pack together: WRITING_STEP_COUNT in all.
  const GAME_STEPS = {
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
    board: [
      m.library_interview_step_board_1,
      m.library_interview_step_board_2,
      m.library_interview_step_board_3,
    ],
  } as const satisfies Record<GameModeId, ReadonlyArray<() => string>>;

  const progressSteps = $derived(
    [...GAME_STEPS[game].map((step) => step()), m.library_interview_step_assemble()].slice(
      0,
      WRITING_STEP_COUNT,
    ),
  );

  async function ask(text?: string, writeNow = false) {
    failure = undefined;
    const hadPlan = plan !== undefined;
    const input = text === undefined ? { locale } : { locale, text, writeNow };
    const exit = await turn.trigger(input);
    if (Exit.isFailure(exit)) {
      failure = interviewFailure(exit.cause);
      return;
    }
    updated = exit.value._tag === "Plan" && hadPlan;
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
    registry.set(planExpandedAtom(game), false);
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
      ? emptyDraft(game, locale)
      : { ...plan, content: JSON.parse(JSON.stringify(plan.content)) };
</script>

{#snippet planActions()}
  <Button variant="outline" onclick={editByHand} disabled={turn.isRunning}>
    <PenLine aria-hidden="true" />
    {m.library_plan_edit()}
  </Button>
  <Button
    onclick={() => plan && save(plan)}
    disabled={turn.isRunning || createPack.isRunning}
  >
    {createPack.isRunning ? m.library_saving() : m.library_plan_save()}
  </Button>
{/snippet}

<!-- On a phone the brief is a line of chips at the top of the chat, once it holds anything. -->
{#snippet briefChips()}
  <BriefStrip settled={settledLabels} scroll />
{/snippet}

<!-- On a phone the plan arrives inside the conversation, as a card under its message. -->
{#snippet inlinePlan()}
  {#if plan}
    <div class="interview__inline-plan">
      <PlanView {plan} {updated} preview />
    </div>
  {/if}
{/snippet}

<!-- On a phone the plan's Edit and Save stay in reach, in a bar over the composer. -->
{#snippet phoneActions()}
  {@render planActions()}
{/snippet}

<AppPageHeader {title} {backHref} {backLabel} inline>
  {#snippet actions()}
    {#if mode === "chat" && interview.current.messages.length > 1}
      <Button
        variant="ghost"
        size="sm"
        class="interview__restart"
        onclick={startOver}
        disabled={turn.isRunning}
        aria-label={m.library_interview_restart()}
      >
        <RotateCcw aria-hidden="true" />
        <span class="interview__restart-label">{m.library_interview_restart()}</span>
      </Button>
    {/if}
  {/snippet}
</AppPageHeader>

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
    <div class="interview__chat">
      <InterviewChat
        messages={interview.current.messages}
        choices={interview.current.choices}
        progress={progress.current}
        {progressSteps}
        {failure}
        maxLength={INTERVIEW_LIMITS.textMax}
        onSend={(text) => void ask(text)}
        onRetry={() => void ask()}
        onWriteByHand={editByHand}
        head={brief.current.settled.length > 0 ? briefChips : undefined}
        after={plan ? inlinePlan : undefined}
        footer={plan ? phoneActions : undefined}
      />
    </div>

    <div class="interview__side" aria-live="polite">
      {#if plan}
        <section class="interview__plan">
          <BriefStrip settled={settledLabels} class="interview__plan-brief" />
          <PlanView {plan} {updated} actions={planActions} />
        </section>
      {:else}
        <BriefPanel
          gameId={game}
          view={brief.current}
          busy={turn.isRunning}
          onWriteNow={() => void ask(m.library_brief_write_now(), true)}
        />
      {/if}
    </div>
  </div>
{/if}

<style>
  /* One height in every state, so the chat never jumps when a question, the typing dots or the
     plan arrives; the transcript and the plan scroll inside it. */
  .interview {
    /* The window less the app header, the page title above and the page's bottom inset. */
    --interview-height: clamp(28rem, calc(100dvh - 10rem - var(--page-bottom)), 54rem);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .interview__chat {
    height: var(--interview-height);
    min-width: 0;
  }

  .interview__side {
    display: none;
  }

  .interview__inline-plan {
    padding: 0 var(--space-4);
    overflow: hidden;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--shadow-sm);
  }

  /* A column that scrolls rather than squeezes its parts to the panel's height. */
  .interview__plan {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    height: 100%;
    padding: var(--card-padding) var(--card-padding) 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .interview__plan > :global(*) {
    flex-shrink: 0;
  }

  .interview :global(.interview__plan-brief) {
    padding-bottom: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  /* On a phone "Start over" is its icon, so the title keeps the row. */
  @media (max-width: 639px) {
    :global(.interview__restart) {
      width: var(--control-height-sm);
      padding: 0;
    }

    .interview__restart-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  .interview__edit {
    display: grid;
    gap: var(--space-3);
  }

  .interview__edit-bar {
    display: flex;
  }

  /* Side by side: the brief, then the plan, stands beside the chat; the chat drops the phone's
     chips and inline plan. */
  @media (min-width: 960px) {
    .interview {
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      gap: var(--space-6);
      height: var(--interview-height);
    }

    .interview__chat,
    .interview__side {
      display: block;
      height: 100%;
      min-height: 0;
    }

    .interview__side > :global(*) {
      height: 100%;
    }

    .interview :global(.chat__head),
    .interview :global(.chat__after),
    .interview :global(.chat__footer) {
      display: none;
    }
  }
</style>
