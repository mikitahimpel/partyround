<script lang="ts">
  import { reveal } from "@partyround/ui/motion";

  type ProofPoint = {
    readonly value: string;
    readonly label: string;
  };

  type Props = {
    label: string;
    points: ReadonlyArray<ProofPoint>;
  };

  let { label, points }: Props = $props();
</script>

<section class="proof-strip" aria-label={label} {@attach reveal()}>
  {#each points as point (point.value)}
    <article data-reveal>
      <strong>{point.value}</strong>
      <span>{point.label}</span>
    </article>
  {/each}
</section>

<style>
  /* Three facts set apart by space alone: no rule above or between them. */
  .proof-strip {
    display: grid;
    gap: var(--space-6);
    width: min(100%, var(--public-content-width));
    margin: 0 auto var(--space-24);
    padding-inline: var(--public-gutter);
  }

  @media (min-width: 720px) {
    .proof-strip {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-8);
    }
  }

  article {
    display: grid;
    align-content: start;
    gap: var(--space-1);
  }

  strong {
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  span {
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }
</style>
