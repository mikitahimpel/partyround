PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_player` (
	`user_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`is_admin` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_player`("user_id", "status", "is_admin") SELECT "user_id", "status", "is_admin" FROM `player`;--> statement-breakpoint
DROP TABLE `player`;--> statement-breakpoint
ALTER TABLE `__new_player` RENAME TO `player`;--> statement-breakpoint
PRAGMA foreign_keys=ON;