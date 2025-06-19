CREATE TABLE `game` (
	`status` text NOT NULL,
	`connection_string` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `player` (
	`user_id` text NOT NULL,
	`status` text NOT NULL,
	`is_admin` integer NOT NULL
);
