import type { PropName } from "$lib/components/prop";

/** A step of "How it starts": a card with its prop, a title and one line. */
export interface HowItPlaysStep {
  readonly title: string;
  readonly copy: string;
  readonly prop: PropName;
}

/** A quick fact under the hero, with its prop. */
export interface ProofPoint {
  readonly value: string;
  readonly label: string;
  readonly prop: PropName;
}
