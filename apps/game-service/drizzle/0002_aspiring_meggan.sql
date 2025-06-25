CREATE TABLE `role` (
	`name` text,
	`created_by` text NOT NULL,
	`created_to` text NOT NULL,
	`round` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `player`(`user_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_to`) REFERENCES `player`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `game` ADD `active_round` integer;