<script lang="ts">
  import { JoinRoomTrigger } from "$lib/modules/command-palette";
  import { ThemeSwitcher } from "$lib/modules/theme";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";
  import LanguageSwitcher from "../language-switcher.svelte";
  import BrandLockup from "./brand-lockup.svelte";

  const year = new Date().getFullYear();

  const gameLinks = $derived([
    { href: "/online-party-games", label: m.public_footer_all_games() },
    { href: "/who-am-i-game-online", label: m.public_footer_who_am_i() },
    { href: "/quiz-game-with-friends", label: m.public_footer_quiz() },
    { href: "/category-quiz-game", label: boardName() },
    { href: "/signal-word-game", label: m.public_footer_signal() },
  ]);

  const accountLinks = $derived([
    { href: "/login", label: m.public_footer_sign_in() },
    { href: "/signup", label: m.public_footer_create_account() },
    { href: "/privacy", label: m.public_footer_privacy() },
    { href: "/terms", label: m.public_footer_terms() },
  ]);
</script>

<footer class="public-footer" aria-label={m.public_footer_label()}>
  <div class="public-footer__inner">
    <div class="public-footer__brand">
      <BrandLockup />
      <p>{m.public_footer_tagline()}</p>
    </div>

    <nav class="public-footer__column" aria-label={m.public_footer_games()}>
      <h2>{m.public_footer_games()}</h2>
      <ul>
        {#each gameLinks as link (link.href)}
          <li><a href={link.href}>{link.label}</a></li>
        {/each}
      </ul>
    </nav>

    <nav class="public-footer__column" aria-label={m.public_footer_account()}>
      <h2>{m.public_footer_account()}</h2>
      <ul>
        {#each accountLinks as link (link.href)}
          <li><a href={link.href} rel="nofollow">{link.label}</a></li>
        {/each}
        <li>
          <JoinRoomTrigger class="public-footer__join">{m.public_footer_join()}</JoinRoomTrigger>
        </li>
      </ul>
    </nav>
  </div>

  <div class="public-footer__bar">
    <span>{m.public_footer_rights({ year: String(year) })}</span>
    <div class="public-footer__settings">
      <LanguageSwitcher />
      <ThemeSwitcher />
    </div>
  </div>
</footer>

<style>
  .public-footer {
    --footer-gutter: var(--public-gutter, 1rem);
    width: min(
      calc(100% - 2 * var(--footer-gutter)),
      calc(var(--public-content-width, 76rem) - 2 * var(--footer-gutter))
    );
    margin: var(--space-24) auto 0;
    padding: var(--space-10) 0 var(--space-8);
    border-top: 1px solid var(--color-border);
  }

  .public-footer__inner {
    display: grid;
    gap: var(--space-8);
  }

  @media (min-width: 768px) {
    .public-footer__inner {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
    }
  }

  .public-footer__brand {
    display: grid;
    align-content: start;
    gap: var(--space-3);
  }

  .public-footer__brand p {
    max-width: 30ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .public-footer__column h2 {
    margin: 0 0 var(--space-3);
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
  }

  .public-footer__column ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .public-footer__column a,
  .public-footer__column :global(.public-footer__join) {
    padding: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--duration-fast) var(--ease-standard);
  }

  @media (hover: hover) and (pointer: fine) {
    .public-footer__column a:hover,
    .public-footer__column :global(.public-footer__join:hover) {
      color: var(--color-foreground);
    }
  }

  .public-footer__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    margin-top: var(--space-10);
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
  }

  .public-footer__settings {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
</style>
