<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const LINKS = [
    {
      href: "/app/library",
      image: "/images/props/question-card-stack.png",
      title: m.library_title,
      body: () => m.dashboard_prepare_library_body({ name: boardName() }),
    },
    {
      href: "/app/nights",
      image: "/images/props/game-props-collage.png",
      title: m.nights_title,
      body: m.dashboard_prepare_nights_body,
    },
    {
      href: "/display",
      image: "/images/props/invite-code-tile.png",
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
          <span class="prepare__media" aria-hidden="true">
            <img src={link.image} alt="" loading="lazy" decoding="async" />
          </span>
        {/snippet}
        {#snippet trailing()}<ArrowRight class="prepare__arrow" aria-hidden="true" />{/snippet}
      </Row>
    {/each}
  </RowList>
</Section>

<style>
  .prepare__media {
    position: relative;
    width: var(--row-media-size);
    height: var(--row-media-size);
    overflow: hidden;
    background: var(--color-stage);
    border-radius: var(--control-radius);
  }

  .prepare__media img {
    position: absolute;
    inset: 10%;
    width: 80%;
    height: 80%;
    object-fit: contain;
  }

  :global(.prepare__arrow) {
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-muted);
  }
</style>
