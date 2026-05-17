<script lang="ts">
  type Props = {
    href?: string;
    class?: string;
    label?: string;
  };
  let { href = "/", class: className = "", label = "PartyRound" }: Props = $props();
</script>

<a {href} class="brand-lockup {className}">
  <span class="brand-mark" aria-hidden="true"></span>
  <span>{label}</span>
</a>

<style>
  .brand-lockup {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    color: #101014;
    font-weight: 760;
    white-space: nowrap;
    text-decoration: none;
  }

  .brand-lockup:hover,
  .brand-lockup:focus,
  .brand-lockup:focus-visible,
  .brand-lockup:active,
  .brand-lockup:visited {
    text-decoration: none;
  }

  .brand-mark {
    display: inline-block;
    width: 2.15rem;
    height: 2.15rem;
    background: url("/images/brand-mark.svg") no-repeat center / contain;
    filter: drop-shadow(0 12px 28px rgba(16, 16, 20, 0.16));
  }
</style>
