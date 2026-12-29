<script lang="ts">
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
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

<!-- The field's error shows after the first blur (FormField decides), in the shared Field
     message slot, so auth forms share the rest of the app's label, control and help rhythm. -->
<Field {id} {label} error={field.error}>
  {#snippet children(attributes)}
    <Input
      {...attributes}
      {type}
      {autocomplete}
      {placeholder}
      value={field.value}
      onblur={field.blur}
      oninput={(e: Event) => {
        oninput?.();
        field.value = (e.target as HTMLInputElement).value;
      }}
    />
  {/snippet}
</Field>
