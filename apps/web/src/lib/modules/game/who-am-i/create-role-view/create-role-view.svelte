<script lang="ts">
  import { Sparkles, Check } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getActionsContext } from "$lib/modules/game/core";
  import RoleSuggestions from "../role-suggestions/role-suggestions.svelte";
  import * as m from "$lib/paraglide/messages";

  const { sendAction } = getActionsContext();

  let roleName = $state("");
  let submitted = $state(false);

  // A small in-house bank for inspiration. The server-side suggestion API is not in scope
  // for this view's design; reviewers asked to "restyle to fit the new card system" only.
  const seededSuggestions = [
    "Beyoncé",
    "David Attenborough",
    "Serena Williams",
    "Hayao Miyazaki",
    "Lionel Messi",
    "Greta Thunberg",
    "Frida Kahlo",
    "Anthony Bourdain",
  ];

  function pickSuggestion(name: string) {
    roleName = name;
  }

  function handleSubmit() {
    if (!roleName.trim()) return;
    sendAction("setup-role-name", { name: roleName.trim() });
    submitted = true;
  }
</script>

<section class="create-role-panel" aria-label={m.game_whoami_create_title()}>
  <header class="create-role-panel__head">
    <span class="create-role-panel__eyebrow">
      <Sparkles class="create-role-panel__eyebrow-icon" />
      {m.game_whoami_create_eyebrow()}
    </span>
    <h2 class="create-role-panel__title">{m.game_whoami_create_title()}</h2>
    <p class="create-role-panel__copy">{m.game_whoami_create_description()}</p>
  </header>

  <div class="create-role-panel__body">
    {#if submitted}
      <div class="create-role-panel__submitted" role="status">
        <span class="create-role-panel__submitted-mark" aria-hidden="true">
          <Check />
        </span>
        <div>
          <strong>{m.game_whoami_create_submitted_title()}</strong>
          <p>{m.game_whoami_create_submitted_copy()}</p>
        </div>
      </div>
    {:else}
      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="create-role-panel__form">
        <Label for="role" class="create-role-panel__label">{m.game_whoami_create_name_label()}</Label>
        <div class="create-role-panel__field-row">
          <Input
            id="role"
            bind:value={roleName}
            placeholder={m.game_whoami_create_name_placeholder()}
            class="create-role-panel__input"
            autocomplete="off"
          />
          <Button
            type="submit"
            class="create-role-panel__submit"
            disabled={!roleName.trim()}
            size="lg"
          >
            {m.game_whoami_create_submit()}
          </Button>
        </div>

        <div class="create-role-panel__suggest">
          <span class="create-role-panel__suggest-label">Need a spark?</span>
          <RoleSuggestions
            suggestions={seededSuggestions}
            onSelect={pickSuggestion}
            loading={false}
          />
        </div>
      </form>
    {/if}
  </div>
</section>

<style>
  /* Frost panel — single container, no card-in-card. */
  .create-role-panel {
    display: flex;
    flex-direction: column;
    gap: 1.05rem;
    /* Asymmetric bottom: extra rhythm under the suggestion chips that drop below the form. */
    padding: 1.4rem 1.4rem 1.5rem;
    background: rgba(255, 255, 255, 0.74);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
    min-width: 0;
  }

  .create-role-panel__head {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .create-role-panel__eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    width: fit-content;
    color: rgba(16, 16, 20, 0.6);
    font-size: 0.72rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  :global(.create-role-panel__eyebrow-icon) {
    width: 0.95rem;
    height: 0.95rem;
  }

  .create-role-panel__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.55rem, 2.6vw, 1.85rem);
    font-weight: 600;
    line-height: 1.04;
    letter-spacing: 0;
  }

  .create-role-panel__copy {
    margin: 0;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.96rem;
    line-height: 1.55;
    max-width: 48ch;
  }

  .create-role-panel__body {
    display: flex;
    flex-direction: column;
    gap: 0.95rem;
  }

  .create-role-panel__form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  /* Screen-reader-only label — input gets enough context from placeholder + heading. */
  :global(.create-role-panel__label) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  .create-role-panel__field-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.65rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .create-role-panel__field-row {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.75rem;
      align-items: stretch;
    }
  }

  :global(.create-role-panel__input) {
    min-height: 3.25rem;
    padding-inline: 1.05rem;
    font-size: 1.02rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(255, 255, 255, 0.78)),
      rgba(255, 255, 255, 0.82);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.82),
      0 10px 24px rgba(16, 16, 20, 0.05);
  }

  @media (min-width: 1024px) {
    :global(.create-role-panel__input) {
      min-height: 4rem;
      font-size: 1.08rem;
    }
  }

  :global(.create-role-panel__submit) {
    min-height: 3.25rem;
    padding-inline: 1.4rem;
    background: #101014;
    color: #fff;
    /* Child of the frost panel — radius sits one step under the parent's --radius. */
    border-radius: var(--radius-sm);
    box-shadow:
      0 18px 38px rgba(16, 16, 20, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  @media (min-width: 1024px) {
    :global(.create-role-panel__submit) {
      min-height: 4rem;
      min-width: 12rem;
      font-size: 1.05rem;
    }
  }

  .create-role-panel__suggest {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  /* Quiet utility label — distinct from the panel's primary eyebrow,
     reads as a side helper rather than a competing section header. */
  .create-role-panel__suggest-label {
    color: rgba(16, 16, 20, 0.42);
    font-size: 0.68rem;
    font-weight: 580;
    line-height: 1;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  /* Submitted confirmation — planning phase's dominant accent is cyan
     per the in-room color semantics doc (green = ready ONLY). */
  .create-role-panel__submitted {
    display: flex;
    align-items: center;
    gap: 0.95rem;
    padding: 1rem 1.05rem;
    color: #101014;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.12), transparent 8rem),
      rgba(35, 183, 210, 0.08);
    border: 1px solid rgba(35, 183, 210, 0.26);
    border-radius: var(--radius);
  }

  .create-role-panel__submitted-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 2.4rem;
    height: 2.4rem;
    color: #fff;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 12px 24px rgba(35, 183, 210, 0.32);
  }

  .create-role-panel__submitted-mark :global(svg) {
    width: 1.1rem;
    height: 1.1rem;
  }

  .create-role-panel__submitted strong {
    display: block;
    color: #0e7c95;
    font-size: 0.98rem;
    font-weight: 780;
  }

  .create-role-panel__submitted p {
    margin-top: 0.18rem;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.88rem;
    line-height: 1.45;
  }
</style>
