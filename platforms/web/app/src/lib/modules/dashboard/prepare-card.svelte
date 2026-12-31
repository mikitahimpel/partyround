<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { Prop } from "$lib/components/prop";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const LINKS = [
    {
      href: "/app/library",
      prop: "question-card-stack",
      title: m.library_title,
      body: () => m.dashboard_prepare_library_body({ name: boardName() }),
    },
    {
      href: "/app/nights",
      prop: "game-props-collage",
      title: m.nights_title,
      body: m.dashboard_prepare_nights_body,
    },
    {
      href: "/display",
      prop: "invite-code-tile",
      title: m.dashboard_prepare_screen_title,
      body: m.dashboard_prepare_screen_body,
    },
  ] as const;
</script>

<Section title={m.dashboard_prepare_heading()}>
  <RowList>
    {#each LINKS as link (link.href)}
      <Row title={link.title()} detail={link.body()} href={link.href} wrapDetail>
        {#snippet leading()}
          <span class="prepare__media"><Prop name={link.prop} /></span>
        {/snippet}
        {#snippet trailing()}<ArrowRight class="prepare__arrow" aria-hidden="true" />{/snippet}
      </Row>
    {/each}
  </RowList>
</Section>

<style>
  /* The prop on a small stage tile, a tenth of the tile clear on every side. */
  .prepare__media {
    --prepare-media-inset: calc(var(--row-media-size) / 10);
    --prop-slot: calc(var(--row-media-size) - 2 * var(--prepare-media-inset));
    display: grid;
    width: var(--row-media-size);
    height: var(--row-media-size);
    padding: var(--prepare-media-inset);
    box-sizing: border-box;
    background: var(--color-stage);
    border-radius: var(--control-radius);
  }

  :global(.prepare__arrow) {
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-muted);
  }
</style>
