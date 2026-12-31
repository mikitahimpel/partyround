<script lang="ts">
  import { page } from "$app/state";
  import { localeHref } from "$lib/core";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Seo from "$lib/components/seo.svelte";
  import { PublicPanel, PublicSection, PublicStage } from "$lib/components/layout";
  import {
    ClaudeChatScene,
    claudeCodeCommand,
    claudeFaq,
    CopyField,
    examplePrompts,
    mcpUrlFor,
    webConnectSteps,
  } from "$lib/modules/claude";
  import {
    FaqSection,
    faqPageSchema,
    FeatureCard,
    FeatureGrid,
    PageHero,
    SectionHeading,
    webPageSchema,
  } from "$lib/modules/landing";
  import { Button } from "@partyround/ui/button";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const PATH = "/claude";
  const CONNECT_ID = "connect";

  const title = $derived(m.claude_seo_title());
  const description = $derived(m.claude_seo_description({ name: boardName() }));
  const mcpUrl = $derived(mcpUrlFor(page.url.origin));
  const faqItems = $derived(claudeFaq());
  const pageSchema = $derived([
    webPageSchema(page.url.origin, PATH, m.claude_hero_title(), description),
    faqPageSchema(faqItems),
  ]);
</script>

<Seo {title} {description} path={PATH} jsonLd={pageSchema} />

<PublicStage variant="landing">
  <PageHero
    kicker={m.claude_kicker()}
    title={m.claude_hero_title()}
    copy={m.claude_hero_copy()}
    sceneHeight="content"
  >
    {#snippet actions()}
      <Button href="#{CONNECT_ID}" size="lg">
        {m.claude_hero_connect()}
        <ArrowRight />
      </Button>
      <Button href={localeHref("/signup")} size="lg" variant="outline" rel="nofollow">
        {m.claude_hero_signup()}
      </Button>
    {/snippet}
    {#snippet scene()}<ClaudeChatScene />{/snippet}
  </PageHero>

  <FeatureGrid label={m.claude_can_title()}>
    <FeatureCard prop="question-card-stack" title={m.claude_can_packs_title()}>
      {m.claude_can_packs_copy({ name: boardName() })}
    </FeatureCard>
    <FeatureCard prop="timer-puck" title={m.claude_can_nights_title()}>
      {m.claude_can_nights_copy()}
    </FeatureCard>
    <FeatureCard prop="invite-code-tile" title={m.claude_can_start_title()}>
      {m.claude_can_start_copy()}
    </FeatureCard>
  </FeatureGrid>

  <PublicSection class="claude-connect" labelledby="claude-connect-title">
    <div id={CONNECT_ID} class="claude-connect__anchor">
      <SectionHeading
        id="claude-connect-title"
        kicker={m.claude_connect_kicker()}
        title={m.claude_connect_title()}
      >
        {#snippet copy()}{m.claude_connect_copy()}{/snippet}
      </SectionHeading>
    </div>
    <div class="claude-connect__ways">
      <PublicPanel class="claude-connect__way">
        <h3>{m.claude_connect_web_title()}</h3>
        <ol>
          {#each webConnectSteps() as step (step)}<li>{step}</li>{/each}
        </ol>
        <CopyField value={mcpUrl} label={m.claude_connect_url_label()} />
        <p class="claude-connect__note">{m.claude_connect_web_note()}</p>
      </PublicPanel>
      <PublicPanel class="claude-connect__way">
        <h3>{m.claude_connect_code_title()}</h3>
        <ol>
          <li>
            {m.claude_connect_code_step_1()}
            <CopyField value={claudeCodeCommand(mcpUrl)} label={m.claude_connect_code_title()} />
          </li>
          <li>{m.claude_connect_code_step_2()}</li>
        </ol>
      </PublicPanel>
    </div>
  </PublicSection>

  <PublicSection class="claude-asks" labelledby="claude-asks-title">
    <SectionHeading id="claude-asks-title" kicker={m.claude_ask_kicker()} title={m.claude_ask_title()}>
      {#snippet copy()}{m.claude_ask_copy()}{/snippet}
    </SectionHeading>
    <ul class="claude-asks__list">
      {#each examplePrompts() as prompt (prompt)}
        <li><q>{prompt}</q></li>
      {/each}
    </ul>
  </PublicSection>

  <FaqSection kicker={m.claude_faq_kicker()} title={m.claude_faq_title()} items={faqItems} />
</PublicStage>

<style>
  :global(.claude-connect),
  :global(.claude-asks) {
    display: grid;
    gap: var(--space-8);
    margin-bottom: var(--space-24);
  }

  /* The hero's button jumps here; keep the heading clear of the sticky header. */
  .claude-connect__anchor {
    scroll-margin-top: var(--space-24);
  }

  .claude-connect__ways {
    display: grid;
    gap: var(--space-4);
  }

  @media (min-width: 1024px) {
    .claude-connect__ways {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }
  }

  /* The steps sit at the top of a card stretched to its neighbour's height. */
  :global(.claude-connect__way) {
    display: grid;
    align-content: start;
    gap: var(--space-4);
    min-width: 0;
    padding: var(--card-padding);
  }

  :global(.claude-connect__way) h3 {
    margin: 0;
    font-size: var(--text-title-3);
    line-height: var(--text-title-3--line-height);
  }

  :global(.claude-connect__way) ol {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding-inline-start: var(--space-5);
    line-height: var(--text-body--line-height);
  }

  /* A grid item keeps its content's width by default; the long command must scroll instead. */
  :global(.claude-connect__way) li {
    display: list-item;
    min-width: 0;
  }

  :global(.claude-connect__way) li > :global(.copy-field) {
    margin-top: var(--space-2);
  }

  .claude-connect__note {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .claude-asks__list {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 768px) {
    .claude-asks__list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .claude-asks__list li {
    padding: var(--space-4) var(--card-padding);
    font-size: var(--text-body-lg);
    line-height: var(--text-body-lg--line-height);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* A prompt is quoted in the page's language: “…” in English, «…» in Russian. */
  .claude-asks__list q {
    quotes: "“" "”" "‘" "’";
  }

  :global(:lang(ru)) .claude-asks__list q {
    quotes: "«" "»" "„" "“";
  }
</style>
