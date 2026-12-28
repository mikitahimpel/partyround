CREATE TABLE `display_pairing` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`code` text NOT NULL,
	`status` text NOT NULL,
	`room_code` text,
	`expires_at` integer NOT NULL,
	`paired_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `display_pairing_open_code` ON `display_pairing` (`code`) WHERE "display_pairing"."status" = 'unpaired';--> statement-breakpoint
CREATE INDEX `display_pairing_room_code` ON `display_pairing` (`room_code`);