<script lang="ts">
  import { LoaderCircle } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { EntryRow } from "$lib/modules/game/core";

  type Props = {
    id: string;
    label: string;
    placeholder: string;
    submitLabel: string;
    sendingLabel: string;
    isSending: boolean;
    value: string;
    onSubmit: (value: string) => void;
  };

  let {
    id,
    label,
    placeholder,
    submitLabel,
    sendingLabel,
    isSending,
    value = $bindable(),
    onSubmit,
  }: Props = $props();

  const trimmed = $derived(value.trim());

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (isSending || trimmed.length === 0) return;
    onSubmit(trimmed);
  }
</script>

<form class="role-field" onsubmit={submit}>
  <Label for={id} class="role-field__label">{label}</Label>
  <EntryRow>
    {#snippet field()}
      <Input
        {id}
        bind:value
        {placeholder}
        class="role-field__input"
        autocomplete="off"
        autocapitalize="words"
        enterkeyhint="send"
        maxlength={80}
      />
    {/snippet}
    {#snippet action()}
      <Button
        type="submit"
        size="lg"
        disabled={isSending || trimmed.length === 0}
        aria-busy={isSending}
      >
        {#if isSending}
          <LoaderCircle class="role-field__spinner" aria-hidden="true" />
          {sendingLabel}
        {:else}
          {submitLabel}
        {/if}
      </Button>
    {/snippet}
  </EntryRow>
</form>

<style>
  .role-field {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }

  :global(.role-field__label) {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .role-field :global(.role-field__input) {
    font-size: var(--text-body-lg);
  }

  .role-field :global(.role-field__spinner) {
    animation: role-field-spin 800ms linear infinite;
  }

  @keyframes role-field-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
