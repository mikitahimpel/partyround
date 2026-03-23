import { DurableObject } from "cloudflare:workers";
import { Layer } from "effect";
import { makeDoSqliteLayer } from "@party-games/db";
import {
  PlayerServiceLive,
  PlayerRepositoryLive,
  GameServiceLive,
  GameRepositoryLive,
  RoleRepositoryLive,
  QuizRepositoryLive,
  makeWsBroadcastLayer,
  WhoAmIEngineLive,
  QuizEngineLive,
  handleConnect,
  handleDisconnect,
  handleWsMessage,
  getInitialState,
} from "./lib/modules/game";
import { runWithLayer } from "./lib/run-effect";

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS \`player\` (
	\`user_id\` text PRIMARY KEY NOT NULL,
	\`status\` text NOT NULL,
	\`is_admin\` integer NOT NULL
);
CREATE TABLE IF NOT EXISTS \`game\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`status\` text DEFAULT 'waiting' NOT NULL,
	\`active_round\` integer,
	\`active_role_position\` integer
);
CREATE TABLE IF NOT EXISTS \`role\` (
	\`name\` text,
	\`created_by\` text NOT NULL,
	\`created_to\` text NOT NULL,
	\`round\` integer NOT NULL,
	\`position\` integer NOT NULL,
	\`is_guessed\` integer DEFAULT false NOT NULL,
	PRIMARY KEY(\`created_by\`, \`created_to\`, \`round\`),
	FOREIGN KEY (\`created_by\`) REFERENCES \`player\`(\`user_id\`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (\`created_to\`) REFERENCES \`player\`(\`user_id\`) ON UPDATE no action ON DELETE no action
);
CREATE TABLE IF NOT EXISTS \`question_history\` (
	\`question_hash\` text NOT NULL,
	\`user_id\` text NOT NULL,
	\`seen_at\` integer NOT NULL,
	PRIMARY KEY(\`question_hash\`, \`user_id\`)
);
CREATE TABLE IF NOT EXISTS \`quiz_answer\` (
	\`question_id\` text NOT NULL,
	\`user_id\` text NOT NULL,
	\`selected_option_ids\` text NOT NULL,
	\`text_answer\` text,
	\`answered_at\` integer NOT NULL,
	\`is_correct\` integer NOT NULL,
	\`points\` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(\`question_id\`, \`user_id\`),
	FOREIGN KEY (\`question_id\`) REFERENCES \`quiz_question\`(\`id\`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (\`user_id\`) REFERENCES \`player\`(\`user_id\`) ON UPDATE no action ON DELETE no action
);
CREATE TABLE IF NOT EXISTS \`quiz_question\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`question\` text NOT NULL,
	\`control_type\` text NOT NULL,
	\`options\` text NOT NULL,
	\`correct_answers\` text NOT NULL,
	\`difficulty\` text NOT NULL,
	\`explanation\` text,
	\`round\` integer NOT NULL,
	\`position\` integer NOT NULL,
	\`time_limit\` integer,
	\`points\` integer DEFAULT 10 NOT NULL,
	\`ui_spec\` text
);
CREATE TABLE IF NOT EXISTS \`quiz_team\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`name\` text NOT NULL,
	\`player_ids\` text NOT NULL
);
`;

export class RoomDO extends DurableObject {
  #mode: "who-am-i" | "quiz" = "who-am-i";

  constructor(ctx: DurableObjectState, env: any) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.#runMigrations();
    });
  }

  #runMigrations() {
    // Execute each statement individually since sql.exec doesn't support multiple statements via separator
    const statements = MIGRATION_SQL.split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of statements) {
      this.ctx.storage.sql.exec(stmt + ";");
    }
  }

  #getLayer() {
    const broadcastLayer = makeWsBroadcastLayer(
      () => this.ctx.getWebSockets() as unknown as WebSocket[],
    );

    const dbLayer = makeDoSqliteLayer(this.ctx.storage.sql);

    const repositories = Layer.mergeAll(
      PlayerRepositoryLive,
      GameRepositoryLive,
      RoleRepositoryLive,
      QuizRepositoryLive,
    ).pipe(Layer.provide(dbLayer));

    const engineLayer = this.#mode === "quiz" ? QuizEngineLive : WhoAmIEngineLive;
    const services = Layer.mergeAll(PlayerServiceLive, GameServiceLive, engineLayer);

    return services.pipe(Layer.provide(repositories), Layer.provideMerge(broadcastLayer));
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    const mode = url.searchParams.get("mode");
    if (mode === "quiz" || mode === "who-am-i") {
      this.#mode = mode;
    }

    if (request.headers.get("Upgrade") === "websocket") {
      const userId = url.searchParams.get("userId");
      if (!userId) return new Response("Missing userId", { status: 400 });

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.serializeAttachment({ userId });
      this.ctx.acceptWebSocket(server);

      try {
        await runWithLayer(handleConnect(userId), this.#getLayer());
      } catch (e) {
        server.close();
        return new Response(String(e), { status: 403 });
      }

      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname.endsWith("/state")) {
      try {
        const state = await runWithLayer(getInitialState, this.#getLayer());
        return Response.json(state);
      } catch {
        return Response.json({ game: null, players: [], roles: [] });
      }
    }

    return new Response("Not Found", { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return;
    const attachment = ws.deserializeAttachment() as { userId?: string };
    const userId = attachment?.userId;
    if (!userId) return;

    try {
      const result = await runWithLayer(handleWsMessage(userId, message), this.#getLayer());
      if (result) ws.send(JSON.stringify(result));
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", message: String(e) }));
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as { userId?: string };
    const userId = attachment?.userId;
    if (!userId) return;

    try {
      await runWithLayer(handleDisconnect(userId), this.#getLayer());
    } catch {
      /* disconnect errors are non-actionable */
    }
  }

  async webSocketError(_ws: WebSocket, error: unknown): Promise<void> {
    console.error("WebSocket error:", error);
  }
}
