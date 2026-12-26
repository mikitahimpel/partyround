<script lang="ts">
  type Props = { kicker: string; title: string };
  let { kicker, title }: Props = $props();
</script>

<header class="heading">
  <p>{kicker}</p>
  <h2>{title}</h2>
</header>

<style>
  .heading {
    display: grid;
    gap: var(--space-2);
  }

  p {
    margin: 0;
    color: var(--color-accent-text);
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  h2 {
    margin: 0;
    font-size: 2.6em;
    font-weight: 650;
    letter-spacing: -0.022em;
    line-height: 1.1;
  }
</style>
