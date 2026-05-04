<script lang="ts">
  import type { QuizUISpec, QuizUIElement } from "@party-games/schema/quiz-ui/catalog";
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
      <p class="text-sm italic text-neutral-500">{element.props.text}</p>
    {:else if element.type === "image"}
      <img src={element.props.url} alt={element.props.alt} class="rounded-lg max-w-full" />
    {/if}
  {/if}
{/snippet}

{@render renderElement(spec.root)}
