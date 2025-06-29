PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_role` (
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
INSERT INTO `__new_role`("name", "created_by", "created_to", "round", "position", "is_guessed") SELECT "name", "created_by", "created_to", "round", "position", "is_guessed" FROM `role`;--> statement-breakpoint
DROP TABLE `role`;--> statement-breakpoint
ALTER TABLE `__new_role` RENAME TO `role`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_game` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`active_round` integer,
	`active_role_position` integer
);
--> statement-breakpoint
INSERT INTO `__new_game`("id", "status", "active_round", "active_role_position") SELECT "id", "status", "active_round", "active_role_position" FROM `game`;--> statement-breakpoint
DROP TABLE `game`;--> statement-breakpoint
ALTER TABLE `__new_game` RENAME TO `game`;