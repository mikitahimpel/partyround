import { Context, Data, Effect, Layer, Match, Schema } from "effect";
import { RoomState } from "@partyround/protocol";
import { UnauthorizedError } from "../auth";
import { WorkerEnv } from "../../runtime/worker-env";
import { RoomAccessDeniedError, RoomGatewayError, RoomNotFoundError } from "./room-errors";

const ROOM_ORIGIN = "https://room.internal";
const ROOM_FULL_CODE = "ROOM_FULL";
const ADMISSION_ANSWER_STATUSES = new Set([200, 409]);

const AdmissionAnswer = Schema.Struct({
  allowed: Schema.Boolean,
  code: Schema.optional(Schema.String),
});

export type Admission = Data.TaggedEnum<{
  Admitted: {};
  RoomFull: {};
  Closed: {};
}>;
export const Admission = Data.taggedEnum<Admission>();

export const toAdmission = (answer: typeof AdmissionAnswer.Type): Admission => {
  if (answer.allowed) return Admission.Admitted();
  if (answer.code === ROOM_FULL_CODE) return Admission.RoomFull();
  return Admission.Closed();
};

const roomUrl = (code: string, endpoint: "admission" | "state") =>
  new URL(`/ws/room/${encodeURIComponent(code)}/${endpoint}`, ROOM_ORIGIN);

const gatewayError = (message: string) => (cause: unknown) =>
  new RoomGatewayError({ message, cause });

const readJson = (response: Response) =>
  Effect.tryPromise({ try: () => response.json(), catch: gatewayError("Invalid room response") });

const decodeOrFail = <S extends Schema.Top & { readonly DecodingServices: never }>(
  schema: S,
  value: unknown,
) =>
  Schema.decodeUnknownEffect(schema)(value).pipe(
    Effect.mapError(gatewayError("Unexpected room response")),
  );

const failForStateStatus = (code: string, status: number) =>
  Match.value(status).pipe(
    Match.when(401, () => new UnauthorizedError({ message: "Not authenticated" })),
    Match.when(403, () => new RoomAccessDeniedError({ message: "Not allowed for this room" })),
    Match.when(404, () => new RoomNotFoundError({ code })),
    Match.orElse(() => new RoomGatewayError({ message: `Room state failed with ${status}` })),
  );

type RoomGatewayShape = {
  readonly admission: (code: string) => Effect.Effect<Admission, RoomGatewayError>;
  readonly state: (
    code: string,
    headers: Headers,
  ) => Effect.Effect<
    RoomState,
    RoomGatewayError | UnauthorizedError | RoomAccessDeniedError | RoomNotFoundError
  >;
};

export class RoomGateway extends Context.Service<RoomGateway, RoomGatewayShape>()("RoomGateway") {
  static readonly layer = Layer.effect(
    RoomGateway,
    Effect.gen(function* () {
      const env = yield* WorkerEnv;

      const fetchRoom = (code: string, request: Request) =>
        Effect.tryPromise({
          try: () => env.ROOM_DO.get(env.ROOM_DO.idFromName(code)).fetch(request),
          catch: gatewayError("Room is unreachable"),
        });

      const admission = Effect.fn("RoomGateway.admission")(function* (code: string) {
        const response = yield* fetchRoom(code, new Request(roomUrl(code, "admission")));
        if (!ADMISSION_ANSWER_STATUSES.has(response.status)) {
          return yield* new RoomGatewayError({
            message: `Room admission failed with ${response.status}`,
          });
        }
        const answer = yield* decodeOrFail(AdmissionAnswer, yield* readJson(response));
        return toAdmission(answer);
      });

      const state = Effect.fn("RoomGateway.state")(function* (code: string, headers: Headers) {
        const request = new Request(roomUrl(code, "state"), { headers });
        const response = yield* fetchRoom(code, request);
        if (!response.ok) return yield* failForStateStatus(code, response.status);
        return yield* decodeOrFail(RoomState, yield* readJson(response));
      });

      return RoomGateway.of({ admission, state });
    }),
  );
}
