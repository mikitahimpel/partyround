<script lang="ts">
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

<section class="proof-strip" aria-label={label}>
  {#each points as point (point.value)}
    <article>
      <strong>{point.value}</strong>
      <span>{point.label}</span>
    </article>
  {/each}
</section>

<style>
  .proof-strip {
    display: grid;
    width: min(100%, var(--public-content-width));
    margin: 0 auto var(--space-24);
    padding-inline: var(--public-gutter);
  }

  @media (min-width: 720px) {
    .proof-strip {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  article {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-5) 0;
    border-top: 1px solid var(--color-border);
  }

  @media (min-width: 720px) {
    article + article {
      padding-left: var(--space-6);
      border-left: 1px solid var(--color-border);
    }

    article {
      padding-right: var(--space-6);
    }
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
