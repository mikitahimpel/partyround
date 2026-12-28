CREATE TABLE `host_open_room` (
	`user_id` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`opened_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `display_pairing` ADD `owner_user_id` text;--> statement-breakpoint
ALTER TABLE `display_pairing` ADD `linked_at` integer;--> statement-breakpoint
ALTER TABLE `display_pairing` ADD `link_code` text;--> statement-breakpoint
ALTER TABLE `display_pairing` ADD `link_expires_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `display_pairing_link_code` ON `display_pairing` (`link_code`) WHERE "display_pairing"."link_code" is not null;--> statement-breakpoint
CREATE INDEX `display_pairing_owner` ON `display_pairing` (`owner_user_id`);