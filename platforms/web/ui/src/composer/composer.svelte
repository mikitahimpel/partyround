<script lang="ts">
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import LoaderCircle from "@lucide/svelte/icons/loader-circle";

  type Props = {
    value?: string;
    placeholder: string;
    /** Names the send button for screen readers ("Send"). */
    sendLabel: string;
    /** A message is on its way: the field and the button wait. */
    busy?: boolean;
    disabled?: boolean;
    /** Sends the trimmed text; Enter sends, Shift+Enter starts a new line. */
    onSend: (text: string) => void;
    class?: string;
  };

  let {
    value = $bindable(""),
    placeholder,
    sendLabel,
    busy = false,
    disabled = false,
    onSend,
    class: className,
  }: Props = $props();

  // One line of text keeps the capsule; past it the corner eases to the field radius, since a
  // block taller than a line is never a capsule.
  let input = $state<HTMLTextAreaElement | null>(null);
  let multiline = $state(false);
  const canSend = $derived(!busy && !disabled && value.trim().length > 0);

  function measure() {
    if (input === null) return;
    const oneLine = Number.parseFloat(getComputedStyle(input).minHeight);
    multiline = input.scrollHeight > oneLine + 1;
  }

  $effect(() => {
    void value;
    measure();
  });

  function send() {
    const text = value.trim();
    if (!canSend) return;
    onSend(text);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    send();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    send();
  }
</script>

<!-- One field and its send button in one capsule: the text on the leading side with the field's
     inset, the button inside on the trailing side, centred while the text is one line. The
     field grows a line at a time, up to a few, then scrolls. -->
<form
  class={["composer", className]}
  data-slot="composer"
  data-multiline={multiline || undefined}
  onsubmit={handleSubmit}
>
  <textarea
    bind:this={input}
    bind:value
    class="composer__input"
    rows="1"
    {placeholder}
    aria-label={placeholder}
    disabled={disabled || busy}
    onkeydown={handleKeydown}
  ></textarea>
  <button type="submit" class="composer__send" aria-label={sendLabel} disabled={!canSend}>
    {#if busy}
      <LoaderCircle class="composer__spinner" aria-hidden="true" />
    {:else}
      <ArrowUp aria-hidden="true" />
    {/if}
  </button>
</form>

<style>
  .composer {
    --composer-inset: var(--space-1_5);
    --composer-height: var(--control-height-lg);
    --composer-send: calc(var(--composer-height) - 2 * var(--composer-inset));
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: var(--space-2);
    min-height: var(--composer-height);
    padding: var(--composer-inset) var(--composer-inset) var(--composer-inset) var(--space-4);
    background: var(--color-surface-sunken);
    border-radius: var(--control-radius);
    box-shadow: var(--field-well);
    transition:
      border-radius var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) ease;
  }

  .composer[data-multiline] {
    border-radius: var(--field-radius);
  }

  /* The ring goes round the whole capsule, following its corner, not round the bare text area. */
  .composer:has(.composer__input:focus-visible) {
    background: var(--field-focus-fill);
    outline: var(--focus-ring-width) solid var(--color-ring);
    outline-offset: var(--focus-ring-offset);
  }

  .composer__input {
    align-self: center;
    min-height: var(--composer-send);
    max-height: 9rem;
    padding: calc((var(--composer-send) - var(--text-body--line-height)) / 2) 0;
    border: 0;
    background: transparent;
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    resize: none;
    outline: none;
    field-sizing: content;
  }

  .composer__input::placeholder {
    color: var(--color-foreground-subtle);
  }

  .composer__input:disabled {
    opacity: 0.6;
  }

  .composer__send {
    display: grid;
    place-items: center;
    width: var(--composer-send);
    height: var(--composer-send);
    padding: 0;
    border: 0;
    border-radius: var(--pill-radius);
    background: var(--color-primary);
    color: var(--color-primary-foreground);
    box-shadow: var(--face-elevation);
    cursor: pointer;
    transition:
      var(--press-release),
      opacity var(--duration-fast) ease;
  }

  .composer__send:active:not(:disabled) {
    transform: scale(var(--press-scale));
    transition-duration: var(--duration-press);
  }

  .composer__send:disabled {
    cursor: default;
    opacity: 0.35;
    box-shadow: none;
  }

  .composer__send :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .composer__send :global(.composer__spinner) {
    animation: composer-spin 0.9s linear infinite;
  }

  @keyframes composer-spin {
    to {
      rotate: 360deg;
    }
  }

  /* 16px text stops iOS Safari from zooming into the focused field. */
  @media (pointer: coarse) {
    .composer__input {
      font-size: var(--text-body-lg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .composer__send:active:not(:disabled) {
      transform: none;
    }

    .composer__send :global(.composer__spinner) {
      animation: none;
    }
  }
</style>
