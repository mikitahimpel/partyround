import type { Schema } from "effect";
import { validateField } from "./auth-validation";

export type FormField = {
  value: string;
  readonly error: string | undefined;
  readonly blur: () => void;
  readonly reveal: () => void;
};

// A draft field: its error shows once the user typed in it, left it, or tried to submit.
export function createFormField(schema: Schema.Decoder<unknown>): FormField {
  let value = $state("");
  let touched = $state(false);
  return {
    get value() {
      return value;
    },
    set value(next: string) {
      value = next;
      touched = true;
    },
    get error() {
      return touched ? validateField(schema, value) : undefined;
    },
    blur: () => {
      touched = true;
    },
    reveal: () => {
      touched = true;
    },
  };
}
