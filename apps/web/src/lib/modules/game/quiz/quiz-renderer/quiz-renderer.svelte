<script lang="ts">
  import type { QuizUISpec, QuizUIElement } from "@partyround/schema/quiz-ui/catalog";
  import QuestionCard from "../question-card/question-card.svelte";
  import SingleSelectControl from "../single-select-control/single-select-control.svelte";
  import MultiSelectControl from "../multi-select-control/multi-select-control.svelte";
  import TextInputControl from "../text-input-control/text-input-control.svelte";

  type Props = {
    spec: QuizUISpec;
    selected?: string | null;
    selectedMulti?: ReadonlyArray<string>;
    textValue?: string;
    onSelect?: (optionId: string) => void;
    onToggle?: (optionId: string) => void;
    onSubmit?: (value: string) => void;
    disabled?: boolean;
  };
  let {
    spec,
    selected = null,
    selectedMulti = [],
    textValue = $bindable(""),
    onSelect = () => {},
    onToggle = () => {},
    onSubmit = () => {},
    disabled = false,
  }: Props = $props();

  function getElement(key: string): QuizUIElement | undefined {
    return spec.elements[key];
  }

  function getChildKeys(element: QuizUIElement): ReadonlyArray<string> {
    return element.children;
  }
</script>

{#snippet renderElement(key: string)}
  {@const element = getElement(key)}
  {#if element}
    {#if element.type === "question-card"}
      <QuestionCard
        questionText={element.props.questionText}
        questionNumber={element.props.questionNumber}
        totalQuestions={element.props.totalQuestions}
        difficulty={element.props.difficulty}
        points={element.props.points}
      >
        {#each getChildKeys(element) as childKey}
          {@render renderElement(childKey)}
        {/each}
      </QuestionCard>
    {:else if element.type === "single-select"}
      <SingleSelectControl
        options={element.props.options}
        {selected}
        {onSelect}
        {disabled}
      />
    {:else if element.type === "multi-select"}
      <MultiSelectControl
        options={element.props.options}
        selected={selectedMulti}
        {onToggle}
        {disabled}
      />
    {:else if element.type === "text-input"}
      <TextInputControl
        bind:value={textValue}
        placeholder={element.props.placeholder}
        {onSubmit}
        {disabled}
      />
    {:else if element.type === "hint"}
      <p class="quiz-renderer__hint">{element.props.text}</p>
    {:else if element.type === "image"}
      <img
        src={element.props.url}
        alt={element.props.alt}
        class="quiz-renderer__image"
      />
    {/if}
  {/if}
{/snippet}

{@render renderElement(spec.root)}

<style>
  .quiz-renderer__hint {
    margin: 0;
    padding: 0.7rem 0.95rem;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.92rem;
    font-style: italic;
    line-height: 1.5;
    background: rgba(16, 16, 20, 0.04);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 0.7rem;
  }

  .quiz-renderer__image {
    display: block;
    width: 100%;
    max-width: 44rem;
    max-height: min(52vh, 28rem);
    height: auto;
    margin-inline: auto;
    object-fit: contain;
    object-position: center;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: var(--radius);
    box-shadow: 0 18px 42px rgba(16, 16, 20, 0.08);
  }

  @media (max-width: 640px) {
    .quiz-renderer__image {
      max-height: 20rem;
    }
  }
</style>
