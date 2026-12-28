import { Context, Effect, Layer } from "effect";
import { Base64Url, Hex } from "effect/encoding";
import { PAIRING_CODE_ALPHABET, PAIRING_CODE_LENGTH } from "@partyround/protocol-display";

const TOKEN_BYTES = 32;

const randomCode = () => {
  const draws = crypto.getRandomValues(new Uint32Array(PAIRING_CODE_LENGTH));
  return Array.from(
    draws,
    (draw) => PAIRING_CODE_ALPHABET[draw % PAIRING_CODE_ALPHABET.length],
  ).join("");
};

const randomToken = () => Base64Url.encode(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));

const sha256 = (token: string) =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))).pipe(
    Effect.map((digest) => Hex.encode(new Uint8Array(digest))),
  );

export class PairingSecrets extends Context.Service<PairingSecrets>()("PairingSecrets", {
  make: Effect.succeed({
    displayId: Effect.sync((): string => crypto.randomUUID()),
    code: Effect.sync(randomCode),
    token: Effect.sync(randomToken),
    hash: sha256,
  }),
}) {
  static readonly layer = Layer.effect(PairingSecrets, PairingSecrets.make);
}
