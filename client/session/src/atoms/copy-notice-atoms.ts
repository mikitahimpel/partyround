import { Effect } from "effect";
import { Atom } from "effect/reactivity";

// Long enough to read "Copied" on the button, short enough to copy again without confusion.
export const COPIED_NOTICE_MS = 2000;

/** Whether a "Copy" button, named by `target`, says "Copied" right now. */
export const copiedAtom = Atom.family((_target: string) => Atom.make(false).pipe(Atom.keepAlive));

/**
 * Says "Copied" on the button named by `target` for a moment. Copying again restarts the moment:
 * the earlier run is interrupted before it clears the flag.
 */
export const copiedNoticeAtom = Atom.family((target: string) =>
  Atom.fn(
    Effect.fnUntraced(function* (_: void, get: Atom.FnContext) {
      get.set(copiedAtom(target), true);
      yield* Effect.sleep(COPIED_NOTICE_MS);
      get.set(copiedAtom(target), false);
    }),
  ),
);
