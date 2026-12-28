CREATE TABLE `game_night_rounds` (
	`game_night_id` text NOT NULL,
	`position` integer NOT NULL,
	`game_id` text NOT NULL,
	`pack_id` text NOT NULL,
	`settings` text,
	PRIMARY KEY(`game_night_id`, `position`),
	FOREIGN KEY (`game_night_id`) REFERENCES `game_nights`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `game_night_rounds_pack` ON `game_night_rounds` (`pack_id`);--> statement-breakpoint
CREATE TABLE `game_nights` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`title` text NOT NULL,
	`scheduled_for` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `game_nights_owner` ON `game_nights` (`owner_id`);--> statement-breakpoint
CREATE TABLE `packs` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`game_id` text NOT NULL,
	`title` text NOT NULL,
	`language` text NOT NULL,
	`content` text NOT NULL,
	`source` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `packs_owner_game` ON `packs` (`owner_id`,`game_id`);--> statement-breakpoint
ALTER TABLE `room` ADD `plan` text;