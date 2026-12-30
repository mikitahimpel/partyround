<script lang="ts">
  import { Copy } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import * as m from "$lib/paraglide/messages";
  import { copyText } from "./claude-connect";

  type Props = {
    value: string;
    /** Names the field for screen readers, e.g. "Server URL". */
    label: string;
  };

  let { value, label }: Props = $props();

  async function copy() {
    if (await copyText(value)) toast.success(m.claude_copied());
  }
</script>

<div class="copy-field">
  <code class="copy-field__value" aria-label={label}>{value}</code>
  <Button variant="secondary" onclick={copy} aria-label="{m.claude_copy()}: {label}">
    <Copy aria-hidden="true" />
    {m.claude_copy()}
  </Button>
</div>

<style>
  /* The value takes the row and wraps; Copy keeps a place of its own, so it never covers the end
     of a long command. In a narrow card Copy moves under the value, which keeps the full width
     and breaks between the command's words rather than inside them. */
  .copy-field {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: start;
    min-width: 0;
  }

  /* One line is as tall as the Copy button beside it. It may wrap to several lines, so it takes
     the field radius, not the capsule. */
  .copy-field__value {
    display: flex;
    flex: 1 1 20rem;
    align-items: center;
    min-width: 0;
    min-height: var(--control-height-md);
    padding: var(--space-2) var(--space-3);
    font-family: var(--font-mono);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    background: var(--color-surface-sunken);
    border-radius: var(--field-radius);
    box-shadow: var(--field-well);
  }
</style>
