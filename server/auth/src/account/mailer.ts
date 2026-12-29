import { Context, type Effect } from "effect";
import type { MailerError } from "./account-errors";
import type { OutgoingEmail } from "./account-email";

export type MailerShape = {
  /** False where no sender is configured; then `send` fails without sending. */
  readonly available: boolean;
  readonly send: (email: OutgoingEmail) => Effect.Effect<void, MailerError>;
};

/** Transactional mail: address confirmation and password reset. */
export class Mailer extends Context.Service<Mailer, MailerShape>()("Mailer") {}
