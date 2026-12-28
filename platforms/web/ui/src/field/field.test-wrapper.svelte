<script lang="ts">
  import Input from "../input/input.svelte";
  import Field from "./field.svelte";

  type Props = { help?: string; error?: string };

  let { help, error }: Props = $props();
</script>

<Field id="room-name" label="Room name" {help} {error}>
  {#snippet children(attributes)}
    <Input {...attributes} />
  {/snippet}
</Field>
