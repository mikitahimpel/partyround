<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** The pairing code this screen shows, while it waits for a room. */
    code: string | null;
    /** The demo, offered when this isn't the demo already. */
    demoUrl: string | null;
    onShow: () => void;
  };

  let { code, demoUrl, onShow }: Props = $props();
</script>

<!-- The TV screen is laid out for a wide screen across a room; shrunk into a phone held upright
     its text is a few pixels tall. A phone gets a page of its own instead: what this screen is
     for, the code if it has one, and the way to the demo or to the TV layout anyway. -->
<section class="phone-note" aria-labelledby="phone-note-title">
  <h1 id="phone-note-title" class="phone-note__title">{m.display_phone_title()}</h1>
  <p class="phone-note__body">{m.display_phone_body()}</p>
  {#if code}
    <div class="phone-note__code">
      <span class="phone-note__code-label">{m.display_phone_code_label()}</span>
      <span class="phone-note__code-value">{code}</span>
    </div>
  {/if}
  <div class="phone-note__actions">
    {#if demoUrl}<Button href={demoUrl}>{m.display_phone_demo()}</Button>{/if}
    <Button variant="secondary" onclick={onShow}>{m.display_phone_show()}</Button>
  </div>
</section>

<style>
  .phone-note {
    position: fixed;
    z-index: 20;
    inset: 0;
    display: none;
    align-content: center;
    gap: var(--space-4);
    padding: var(--page-top) var(--page-gutter) var(--page-bottom);
    overflow-y: auto;
    color: var(--color-foreground);
    background: var(--color-background);
  }

  /* Only a phone held upright: a laptop, a TV or a phone turned sideways gets the TV screen. */
  @media (max-width: 599px) and (orientation: portrait) {
    .phone-note {
      display: grid;
    }
  }

  .phone-note__title {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .phone-note__body {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .phone-note__code {
    display: grid;
    gap: var(--space-1);
  }

  .phone-note__code-label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .phone-note__code-value {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-1);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.12em;
  }

  .phone-note__actions {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
</style>
