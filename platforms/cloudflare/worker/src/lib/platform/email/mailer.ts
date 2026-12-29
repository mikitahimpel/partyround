import { Effect, Layer, Option } from "effect";
import { Mailer, MailerError, type OutgoingEmail } from "@partyround/server-auth";
import { EmailConfig } from "../../runtime/config";
import { WorkerEnv } from "../../runtime/worker-env";

const SENDER_NAME = "PartyRound";

const errorMessage = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

/** Mail through a Cloudflare Email Sending `send_email` binding. */
export const mailerFromBinding = (binding: SendEmail, from: string) =>
  Layer.succeed(Mailer, {
    available: true,
    send: (email: OutgoingEmail) =>
      Effect.tryPromise({
        try: () =>
          binding.send({
            from: { email: from, name: SENDER_NAME },
            to: email.to,
            subject: email.subject,
            text: email.text,
            html: email.html,
          }),
        catch: (cause) => new MailerError({ message: errorMessage(cause) }),
      }).pipe(Effect.asVoid, Effect.withSpan("Mailer.send")),
  });

/** Where no sender is configured: nothing goes out, and the features that need mail are off. */
export const mailerUnavailable = Layer.succeed(Mailer, {
  available: false,
  send: () => Effect.fail(new MailerError({ message: "No email sender is configured" })),
});

export const MailerLive = Layer.unwrap(
  Effect.gen(function* () {
    const env = yield* WorkerEnv;
    const { from } = yield* EmailConfig;
    const binding = Option.fromNullishOr(env.EMAIL);
    if (Option.isNone(binding) || Option.isNone(from)) return mailerUnavailable;
    return mailerFromBinding(binding.value, from.value);
  }),
).pipe(Layer.provide(EmailConfig.layer));
