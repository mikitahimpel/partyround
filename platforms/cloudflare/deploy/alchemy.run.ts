import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import type { McpDO, RoomDO } from "@partyround/cloudflare";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";
import { stageMigrations } from "./src/d1-migrations.ts";
import { productionAuthConfig } from "./src/production-config.ts";

const PRODUCTION_STAGE = "production";
// The production web Worker's own domain. www is a plain alias that the web app's hooks redirect
// to the apex: Alchemy's `redirects` adds a zone ruleset, which the deploy token may not edit.
// Dev stages keep workers.dev only, and production keeps its workers.dev URL too.
// D1 answers from its primary only (read replication is off), and every API request runs a few
// D1 queries in a row, so the API Worker runs in the cloud region next to the database: one hop
// from the web Worker instead of one per query. `partyround-db-eu` is served from Frankfurt
// (`served_by_colo: FRA` in a query's metadata). Smart Placement would need steady traffic from
// many places to decide.
const API_PLACEMENT = { mode: "targeted", region: "gcp:europe-west3" } as const;

// Logs and traces for every invocation. Traces show each subrequest (fetch, D1, Durable Object,
// service binding) with its timing, which is what tells where a stalled request waits.
const OBSERVABILITY = {
  enabled: true,
  headSamplingRate: 1,
  logs: { enabled: true, invocationLogs: true, headSamplingRate: 1, persist: true },
  traces: { enabled: true, headSamplingRate: 1, persist: true },
};

const PRODUCTION_DOMAIN = { name: "partyround.day", aliases: ["www.partyround.day"] };

const IMAGES = Cloudflare.R2.Bucket("partyround-images");
const ROOM_DO = Cloudflare.Workers.DurableObject<RoomDO>("ROOM_DO");
const MCP_DO = Cloudflare.Workers.DurableObject<McpDO>("MCP_DO");

const workerSecretNames = [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "BETTER_AUTH_TRUSTED_ORIGINS",
  "DIAGNOSTIC_TOKEN",
  "GOOGLE_AI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "EMAIL_FROM",
] as const;

// Account mail (address confirmation, password reset) goes through Cloudflare Email Sending, a
// `send_email` binding with no key to keep. It is on where EMAIL_FROM names the sender. Under
// `alchemy dev` the binding writes each message to `.alchemy/local/email` instead of sending
// it. In production the sender's domain is a sending subdomain of the zone, which this stack
// declares when EMAIL_SENDING_ZONE_ID is set; the deploy token then needs Email Sending: Edit on
// that zone (docs/email.md).
const declareEmail = Effect.gen(function* () {
  const bindings: Record<string, Cloudflare.Email.SendEmail> = {};
  const from = yield* Config.String("EMAIL_FROM").pipe(Config.option);
  if (Option.isNone(from)) return bindings;
  const zoneId = yield* Config.String("EMAIL_SENDING_ZONE_ID").pipe(Config.option);
  if (Option.isSome(zoneId)) {
    yield* Cloudflare.Email.SendingSubdomain("partyround-mail", {
      zoneId: zoneId.value,
      name: from.value.split("@")[1]!,
      // Sent messages carry confirmation and reset links; Cloudflare keeps no copies of them.
      previewEnabled: false,
    });
  }
  bindings.EMAIL = yield* Cloudflare.Email.SendEmail("EMAIL");
  return bindings;
});

// Fails the stack before anything deploys when production's auth settings are missing or weak.
const checkProductionConfig = Effect.gen(function* () {
  const stage = yield* Alchemy.Stage;
  if (stage === PRODUCTION_STAGE) {
    yield* productionAuthConfig;
  }
});

const loadWorkerSecretEnv = Effect.gen(function* () {
  const env: Record<string, Redacted.Redacted<string>> = {};
  for (const name of workerSecretNames) {
    const value = yield* Config.Redacted(name).pipe(Config.option);
    if (Option.isSome(value)) {
      env[name] = value.value;
    }
  }
  return env;
});

// The D1 resource applies these on every deploy and dev run, before the Worker that binds it.
// A stack may only fail with a ConfigError, so a broken lock or unreadable file is a defect.
// Production's data lives in `partyround-db-eu` (eastern Europe, near the players) since
// 2026-12-28; the old Dallas database was deleted with the owner's approval.
const DATABASE = "partyround-db-eu";

const declareDatabase = Effect.gen(function* () {
  const migrations = yield* stageMigrations().pipe(Effect.orDie);
  const isProduction = (yield* Alchemy.Stage) === PRODUCTION_STAGE;
  return Cloudflare.D1.Database(DATABASE, {
    name: DATABASE,
    primaryLocationHint: "eeur",
    migrations,
  }).pipe(Alchemy.RemovalPolicy.protect(isProduction));
});

export default Alchemy.Stack(
  "partyround",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  // Alchemy resolves the paths below against the working directory: the repository root, where
  // the root package.json scripts and the deploy workflow run it.
  Effect.gen(function* () {
    yield* checkProductionConfig;
    const stage = yield* Alchemy.Stage;
    const workerSecretEnv = yield* loadWorkerSecretEnv;
    const DB = yield* declareDatabase;
    const email = yield* declareEmail;
    const Api = Cloudflare.Worker("partyround-api", {
      name: "partyround-api",
      main: "./platforms/cloudflare/worker/src/worker.ts",
      placement: API_PLACEMENT,
      observability: OBSERVABILITY,
      compatibility: {
        date: "2024-09-23",
        flags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
      },
      dev: {
        port: 1337,
        strictPort: true,
      },
      env: {
        ...workerSecretEnv,
        ...email,
        DB,
        IMAGES,
        ROOM_DO,
        MCP_DO,
      },
    });

    const api = yield* Api;
    // What the web app offers follows what the API Worker can do, in dev as in production.
    const webFlags = {
      // The login pages offer Google only when the API has its OAuth client.
      GOOGLE_SIGN_IN: "GOOGLE_CLIENT_ID" in workerSecretEnv ? "on" : "off",
      // "Forgot password" needs mail; without a sender the login page leaves it out.
      ACCOUNT_EMAIL: "EMAIL" in email ? "on" : "off",
      // Pictures need the Google AI key; without it the editors hide "Draw picture".
      IMAGE_GENERATION: "GOOGLE_AI_API_KEY" in workerSecretEnv ? "on" : "off",
    };
    const Web = Cloudflare.Website.StaticSite("partyround", {
      name: "partyround",
      command: "pnpm --filter @partyround/web build",
      outdir: "platforms/web/app/.cloudflare/output/v1/workers/default/assets",
      main: "./platforms/web/app/worker.ts",
      observability: OBSERVABILITY,
      ...(stage === PRODUCTION_STAGE ? { domain: PRODUCTION_DOMAIN } : {}),
      compatibility: {
        date: "2024-09-23",
        flags: ["nodejs_compat"],
      },
      assets: {
        runWorkerFirst: true,
      },
      // A Worker in `env` becomes a service binding; the web Worker proxies /api through it.
      env: {
        API_WORKER: api,
        ...webFlags,
      },
      dev: {
        command:
          "pnpm --filter @partyround/web exec vp dev --host localhost --port 5173 --strictPort",
        env: {
          PARTYROUND_API_ORIGIN: "http://localhost:1337",
          ...webFlags,
        },
        url: "http://localhost:5173/",
      },
    });
    const web = yield* Web;

    return {
      url: web.url,
      apiUrl: api.url,
    };
  }),
);
