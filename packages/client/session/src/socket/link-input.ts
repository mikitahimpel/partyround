import { Data } from "effect";
import type { ConnectionEvent } from "../connection/connection-state";

export type LinkInput<Message> = Data.TaggedEnum<{
  Connection: { readonly event: ConnectionEvent };
  Server: { readonly message: Message };
}>;

export interface LinkInputDefinition extends Data.TaggedEnum.WithGenerics<1> {
  readonly taggedEnum: LinkInput<this["A"]>;
}

export const LinkInput = Data.taggedEnum<LinkInputDefinition>();
