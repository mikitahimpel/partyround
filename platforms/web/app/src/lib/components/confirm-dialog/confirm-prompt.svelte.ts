/** What a confirmation asks, in the reader's language. */
export interface ConfirmText {
  readonly title: string;
  readonly message: string;
  /** The button that goes ahead: "End round". */
  readonly action: string;
}

interface Pending {
  readonly text: ConfirmText;
  readonly resolve: (confirmed: boolean) => void;
}

/**
 * One question at a time for a `ConfirmDialog`: `ask` opens it and settles with the answer.
 * A second question while one is open answers the first with "no".
 */
export class ConfirmPrompt {
  pending = $state<Pending | null>(null);

  ask(text: ConfirmText): Promise<boolean> {
    this.answer(false);
    return new Promise((resolve) => {
      this.pending = { text, resolve };
    });
  }

  answer(confirmed: boolean) {
    const pending = this.pending;
    this.pending = null;
    pending?.resolve(confirmed);
  }
}
