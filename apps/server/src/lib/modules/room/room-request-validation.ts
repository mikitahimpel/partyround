import { Result, Schema } from "effect";

const STRICT_PARSE_OPTIONS = { onExcessProperty: "error" } as const;

const boundedString = (minimum: number, maximum: number) =>
  Schema.String.check(Schema.isBetweenLength(minimum, maximum), Schema.isPattern(/\S/));

const boundedInteger = (minimum: number, maximum: number) =>
  Schema.Int.check(Schema.isBetween({ minimum, maximum }));

const Locale = Schema.Literals(["en", "ru"]);
const GameMode = Schema.Literals(["who-am-i", "quiz"]);
const RoomStatus = Schema.Literals(["created", "open", "active", "completed", "archived"]);
const QuizTeamMode = Schema.Literals(["ffa", "teams"]);
const QuizDifficulty = Schema.Literals(["easy", "medium", "hard", "mixed"]);
const QuizCategory = Schema.Literals([
  "geography",
  "history",
  "science",
  "nature",
  "sports",
  "entertainment",
  "art",
  "literature",
  "music",
  "technology",
  "economy",
  "politics",
  "persons",
  "food",
  "languages",
  "general",
]);

const QuizConfigBody = Schema.Struct({
  primaryTheme: boundedString(1, 120),
  secondaryTheme: Schema.optional(boundedString(1, 120)),
  category: QuizCategory,
  difficulty: QuizDifficulty,
  teamMode: QuizTeamMode,
  questionCount: boundedInteger(3, 30),
  defaultTimeLimit: Schema.optional(boundedInteger(5, 300)),
});

const RoomSettingsBody = Schema.Struct({
  maxPlayers: boundedInteger(2, 20),
  rounds: Schema.optional(boundedInteger(1, 20)),
  timerSeconds: Schema.optional(boundedInteger(5, 600)),
  teamMode: Schema.optional(QuizTeamMode),
  quizConfig: Schema.optional(QuizConfigBody),
});

const QuizOptionBody = Schema.Struct({
  id: boundedString(1, 100),
  label: boundedString(1, 300),
});

const QuizQuestionBody = Schema.Struct({
  id: boundedString(1, 100),
  question: boundedString(1, 1_000),
  controlType: Schema.Literals(["single-select", "multi-select", "text-input"]),
  options: Schema.Array(QuizOptionBody).check(Schema.isMaxLength(12)),
  correctAnswers: Schema.Array(boundedString(1, 300)).check(Schema.isMaxLength(12)),
  difficulty: QuizDifficulty,
  round: Schema.optional(boundedInteger(0, 100)),
  position: Schema.optional(boundedInteger(0, 100)),
  explanation: Schema.optional(boundedString(1, 2_000)),
  timeLimit: Schema.optional(boundedInteger(5, 600)),
  points: Schema.optional(boundedInteger(0, 1_000)),
});

export const CreateRoomBody = Schema.Struct({
  name: boundedString(1, 80),
  mode: GameMode,
  settings: RoomSettingsBody,
});

export const UpdateRoomBody = Schema.Struct({
  name: Schema.optional(boundedString(1, 80)),
  status: Schema.optional(RoomStatus),
  settings: Schema.optional(RoomSettingsBody),
});

export const JoinRoomBody = Schema.Struct({
  code: Schema.optional(boundedString(1, 16)),
  displayName: Schema.optional(boundedString(1, 40)),
});

export const SuggestRolesBody = Schema.Struct({
  theme: Schema.optional(boundedString(1, 200)),
});

export const GenerateQuizBody = Schema.Struct({
  config: QuizConfigBody,
  locale: Schema.optional(Locale),
});

export const QuizChatBody = Schema.Struct({
  messages: Schema.Array(
    Schema.Struct({
      role: Schema.Literals(["user", "assistant"]),
      content: boundedString(1, 2_000),
    }),
  ).check(Schema.isBetweenLength(1, 20)),
  currentQuestions: Schema.optional(Schema.Array(QuizQuestionBody).check(Schema.isMaxLength(30))),
  config: Schema.optional(QuizConfigBody),
  locale: Schema.optional(Locale),
});

type ValidBody<A> = { readonly ok: true; readonly value: A };
type InvalidBody = { readonly ok: false; readonly response: Response };

export const readValidatedJson = async <A, I>(
  c: any,
  schema: Schema.Codec<A, I>,
  maximumBytes = 64 * 1024,
): Promise<ValidBody<A> | InvalidBody> => {
  const declaredLength = Number(c.req.raw.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maximumBytes) {
    return { ok: false, response: c.json({ error: "Request body is too large" }, 400) };
  }

  let input: unknown;
  try {
    const bytes = await c.req.raw.arrayBuffer();
    if (bytes.byteLength > maximumBytes) {
      return { ok: false, response: c.json({ error: "Request body is too large" }, 400) };
    }
    input = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, response: c.json({ error: "Invalid JSON request body" }, 400) };
  }

  const result = Schema.decodeUnknownResult(schema, STRICT_PARSE_OPTIONS)(input);
  if (Result.isFailure(result)) {
    return { ok: false, response: c.json({ error: "Invalid request body" }, 400) };
  }
  return { ok: true, value: result.success };
};
