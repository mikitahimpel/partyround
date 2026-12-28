// The Image sweep workflow: reports, or with SWEEP_MODE=delete removes, the pictures nothing
// names any more. See docs/operations.md.
import { appendFileSync } from "node:fs";
import { NodeRuntime } from "@effect/platform-node";
import { Config, Console, Effect, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { CloudflareApiError, makeCloudflareApi, type CloudflareApi } from "./cloudflare-api.ts";
import {
  GRACE_PERIOD_MS,
  describePlan,
  imageKey,
  planSweep,
  type ImageFacts,
} from "./image-sweep.ts";

const DATABASE_NAME = "partyround-db-eu";
// Alchemy names the bucket after its logical id and stage; dev stages share the account.
const BUCKET_ID = "partyround-images-production-";
const MILLIS_PER_SECOND = 1000;

// Every text column that can hold a picture id or a URL with one. `images.id` is the picture under
// test; instr() is enough because ids are random UUIDs that no other text contains by chance.
const NAMED_SQL = `(
  EXISTS (SELECT 1 FROM packs WHERE instr(packs.content, images.id) > 0)
  OR EXISTS (SELECT 1 FROM game_night_rounds AS r WHERE instr(coalesce(r.settings, ''), images.id) > 0)
  OR EXISTS (SELECT 1 FROM game_nights AS n WHERE instr(coalesce(n.notes, ''), images.id) > 0)
  OR EXISTS (SELECT 1 FROM room WHERE instr(
    coalesce(room.plan, '') || coalesce(room.settings, '') || coalesce(room.cover_image_url, ''),
    images.id) > 0)
  OR EXISTS (SELECT 1 FROM user WHERE instr(coalesce(user.image, ''), images.id) > 0)
)`;

// ?1 is the cutoff in milliseconds (packs), ?2 in seconds (room timestamps are in seconds).
const OWNER_ACTIVE_SQL = `(
  EXISTS (SELECT 1 FROM packs WHERE packs.owner_id = images.owner_id AND packs.updated_at > ?1)
  OR EXISTS (SELECT 1 FROM room WHERE room.created_by = images.owner_id AND room.updated_at > ?2)
)`;

const FACTS_SQL = `SELECT id, size, source, created_at AS createdAt,
  ${NAMED_SQL} AS named, ${OWNER_ACTIVE_SQL} AS ownerActive FROM images`;

// The checks run again inside the delete, so a pack saved since the report keeps its picture.
const DELETE_SQL = `DELETE FROM images WHERE id = ?3 AND created_at <= ?1
  AND NOT ${NAMED_SQL} AND NOT ${OWNER_ACTIVE_SQL}`;

const FactsRow = Schema.Struct({
  id: Schema.String,
  size: Schema.Number,
  source: Schema.String,
  createdAt: Schema.Number,
  named: Schema.Number,
  ownerActive: Schema.Number,
});

const toFacts = (row: typeof FactsRow.Type): ImageFacts => ({
  ...row,
  named: row.named !== 0,
  ownerActive: row.ownerActive !== 0,
});

const SweepMode = Schema.Literals(["report", "delete"]);

const cutoffParams = (now: number) => {
  const cutoffMs = now - GRACE_PERIOD_MS;
  return [cutoffMs, Math.floor(cutoffMs / MILLIS_PER_SECOND)] as const;
};

const findBucket = Effect.fn("findBucket")(function* (api: CloudflareApi) {
  const names = yield* api.bucketNames();
  const matches = names.filter((name) => name.includes(BUCKET_ID));
  if (matches.length === 1) return matches[0]!;
  return yield* new CloudflareApiError({
    message: `expected one bucket named like ${BUCKET_ID}, found: ${matches.join(", ") || "none"}`,
  });
});

const writeSummary = (markdown: string) =>
  Effect.gen(function* () {
    const path = yield* Config.String("GITHUB_STEP_SUMMARY").pipe(Config.withDefault(""));
    if (path !== "") appendFileSync(path, `${markdown}\n`);
    yield* Console.log(markdown);
  });

const sweep = Effect.gen(function* () {
  const mode = yield* Config.schema(SweepMode, "SWEEP_MODE").pipe(Config.withDefault("report"));
  const api = yield* makeCloudflareApi;
  const databaseId = yield* api.findDatabase(DATABASE_NAME);
  const bucket = yield* findBucket(api);
  const now = Date.now();
  const cutoff = cutoffParams(now);

  const { rows } = yield* api.query(databaseId, FACTS_SQL, cutoff);
  const facts = (yield* Schema.decodeUnknownEffect(Schema.Array(FactsRow))(rows)).map(toFacts);
  const objects = yield* api.listObjects(bucket);
  const plan = planSweep(facts, objects, now);
  yield* writeSummary(`## Image sweep (${mode})\n\n${describePlan(plan, facts.length)}`);
  if (mode === "report") return;

  let removed = 0;
  for (const image of plan.images) {
    const { changes } = yield* api.query(databaseId, DELETE_SQL, [...cutoff, image.id]);
    if (changes === 0) continue;
    yield* api.deleteObject(bucket, imageKey(image.id));
    removed += 1;
  }
  for (const object of plan.strayObjects) {
    yield* api.deleteObject(bucket, object.key);
  }
  const skipped = plan.images.length - removed;
  yield* writeSummary(
    `\nRemoved ${removed} pictures and ${plan.strayObjects.length} stray objects; ` +
      `${skipped} became named or active since the report and were kept.`,
  );
});

NodeRuntime.runMain(sweep.pipe(Effect.provide(FetchHttpClient.layer)));
