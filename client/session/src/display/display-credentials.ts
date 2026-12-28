import { Data, Schema } from "effect";
import { DisplayId, type DisplayRegistration } from "@partyround/protocol-display";

// What a display keeps across reloads: the server knows it by this id and token.
export const DisplayCredentials = Schema.Struct({ displayId: DisplayId, token: Schema.String });
export type DisplayCredentials = typeof DisplayCredentials.Type;

export const credentialsOfRegistration = (
  registration: DisplayRegistration,
): DisplayCredentials => ({ displayId: registration.displayId, token: registration.token });

export class DisplayKey extends Data.Class<{
  readonly roomCode: string;
  readonly displayId: string;
  readonly token: string;
}> {}

export const displayKeyOf = (credentials: DisplayCredentials, roomCode: string) =>
  new DisplayKey({ roomCode, displayId: credentials.displayId, token: credentials.token });
