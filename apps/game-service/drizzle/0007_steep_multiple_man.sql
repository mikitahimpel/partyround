PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_game` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`active_round` integer,
	`active_role_position` integer
);
--> statement-breakpoint
INSERT INTO `__new_game`("id", "status", "active_round", "active_role_position") SELECT "id", "status", "active_round", "active_role_position" FROM `game`;--> statement-breakpoint
DROP TABLE `game`;--> statement-breakpoint
ALTER TABLE `__new_game` RENAME TO `game`;--> statement-breakpoint
PRAGMA foreign_keys=ON;