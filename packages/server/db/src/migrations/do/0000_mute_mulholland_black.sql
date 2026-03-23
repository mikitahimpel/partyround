CREATE TABLE `player` (
	`user_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`is_admin` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `game` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`active_round` integer,
	`active_role_position` integer
);
--> statement-breakpoint
CREATE TABLE `role` (
	`name` text,
	`created_by` text NOT NULL,
	`created_to` text NOT NULL,
	`round` integer NOT NULL,
	`position` integer NOT NULL,
	`is_guessed` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`created_by`, `created_to`, `round`),
	FOREIGN KEY (`created_by`) REFERENCES `player`(`user_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_to`) REFERENCES `player`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `question_history` (
	`question_hash` text NOT NULL,
	`user_id` text NOT NULL,
	`seen_at` integer NOT NULL,
	PRIMARY KEY(`question_hash`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `quiz_answer` (
	`question_id` text NOT NULL,
	`user_id` text NOT NULL,
	`selected_option_ids` text NOT NULL,
	`text_answer` text,
	`answered_at` integer NOT NULL,
	`is_correct` integer NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`question_id`, `user_id`),
	FOREIGN KEY (`question_id`) REFERENCES `quiz_question`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `player`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `quiz_question` (
	`id` text PRIMARY KEY NOT NULL,
	`question` text NOT NULL,
	`control_type` text NOT NULL,
	`options` text NOT NULL,
	`correct_answers` text NOT NULL,
	`difficulty` text NOT NULL,
	`explanation` text,
	`round` integer NOT NULL,
	`position` integer NOT NULL,
	`time_limit` integer,
	`points` integer DEFAULT 10 NOT NULL,
	`ui_spec` text
);
--> statement-breakpoint
CREATE TABLE `quiz_team` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`player_ids` text NOT NULL
);
