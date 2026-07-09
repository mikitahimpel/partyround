import { Effect } from "effect";

const migration0000 = `CREATE TABLE IF NOT EXISTS \`player\` (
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
	FOREIGN KEY (\`created_by\`) REFERENCES \`player\`(\`user_id\`),
	FOREIGN KEY (\`created_to\`) REFERENCES \`player\`(\`user_id\`)
);
CREATE TABLE IF NOT EXISTS \`question_history\` (
	\`question_hash\` text NOT NULL,
	\`user_id\` text NOT NULL,
	\`seen_at\` integer NOT NULL,
	PRIMARY KEY(\`question_hash\`, \`user_id\`)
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
CREATE TABLE IF NOT EXISTS \`quiz_answer\` (
	\`question_id\` text NOT NULL,
	\`user_id\` text NOT NULL,
	\`selected_option_ids\` text NOT NULL,
	\`text_answer\` text,
	\`answered_at\` integer NOT NULL,
	\`is_correct\` integer NOT NULL,
	\`points\` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(\`question_id\`, \`user_id\`),
	FOREIGN KEY (\`question_id\`) REFERENCES \`quiz_question\`(\`id\`),
	FOREIGN KEY (\`user_id\`) REFERENCES \`player\`(\`user_id\`)
);
CREATE TABLE IF NOT EXISTS \`quiz_team\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`name\` text NOT NULL,
	\`player_ids\` text NOT NULL
);`;

const migration0001 = `ALTER TABLE \`player\` ADD COLUMN \`display_name\` text;`;

export const doMigrations = [
  [0, "initial", migration0000],
  [1, "player-display-name", migration0001],
] as const;

export const doMigrationLoader = Effect.succeed(
  doMigrations.map(([id, name, sql]) => ({
    id,
    name,
    sql,
  })),
);
