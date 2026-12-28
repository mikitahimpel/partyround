<script lang="ts">
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import type { FormField } from "./form-field.svelte";

  type Props = {
    id: string;
    label: string;
    type: "text" | "email" | "password";
    autocomplete: "name" | "email" | "current-password" | "new-password";
    placeholder: string;
    field: FormField;
    oninput?: () => void;
  };

  let { id, label, type, autocomplete, placeholder, field, oninput }: Props = $props();
</script>

<div class="auth-panel__field">
  <Label for={id}>{label}</Label>
  <Input
    {id}
    {type}
    {autocomplete}
    {placeholder}
    value={field.value}
    aria-invalid={field.error !== undefined}
    aria-describedby={field.error !== undefined ? `${id}-error` : undefined}
    onblur={field.blur}
    oninput={(e: Event) => {
      oninput?.();
      field.value = (e.target as HTMLInputElement).value;
    }}
  />
  {#if field.error !== undefined}
    <p id={`${id}-error`} class="auth-panel__error">{field.error}</p>
  {/if}
</div>
