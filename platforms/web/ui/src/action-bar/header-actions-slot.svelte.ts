import { getContext, setContext, type Snippet } from "svelte";

const HEADER_ACTIONS_KEY = Symbol("partyround:header-actions");

/** A place in the page's header that a long form's ActionBar lends its buttons to. */
export class HeaderActionsSlot {
  content = $state<Snippet | null>(null);
}

/** Called by the page: its header shows what a long form's bar puts here. */
export const provideHeaderActions = (): HeaderActionsSlot =>
  setContext(HEADER_ACTIONS_KEY, new HeaderActionsSlot());

export const headerActionsSlot = (): HeaderActionsSlot | undefined =>
  getContext<HeaderActionsSlot | undefined>(HEADER_ACTIONS_KEY);
