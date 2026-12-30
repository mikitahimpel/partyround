<script lang="ts">
  import { ArrowRight, MessagesSquare } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import { CLAUDE_PAGE_PATH } from "./claude-connect";
</script>

<!-- An optional helper, so it takes the dashed surface and a quiet button, never the page's main
     action. -->
<Section variant="dashed" level={3} title={m.claude_offer_title()} class="claude-offer">
  {#snippet media()}<MessagesSquare aria-hidden="true" />{/snippet}
  <div class="claude-offer__body">
    <p>{m.claude_offer_body()}</p>
    <Button href={CLAUDE_PAGE_PATH} variant="secondary" size="sm">
      {m.claude_offer_action()}
      <ArrowRight aria-hidden="true" />
    </Button>
  </div>
</Section>

<style>
  .claude-offer__body {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  .claude-offer__body p {
    flex: 1 1 20rem;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
