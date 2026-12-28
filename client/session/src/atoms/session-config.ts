import { Atom } from "effect/reactivity";
import { Option } from "effect";
import type { SessionConfigShape } from "../socket/session-config";

export interface Credentials {
  readonly userId: string;
  readonly token: string | null;
}

// The host app sets both on start: the web from its origin and storage, the TV from pairing.
export const sessionConfigAtom = Atom.make<SessionConfigShape>({
  apiUrl: "http://localhost/api",
}).pipe(Atom.keepAlive);

export const credentialsAtom = Atom.make<Option.Option<Credentials>>(Option.none()).pipe(
  Atom.keepAlive,
);
