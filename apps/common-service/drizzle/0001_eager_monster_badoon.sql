CREATE TABLE `game_session` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`connection_string` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `game_session_connection_string_unique` ON `game_session` (`connection_string`);