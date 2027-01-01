CREATE TABLE `room_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`position` integer NOT NULL,
	`game_id` text NOT NULL,
	`pack_id` text,
	`round` text,
	`added_at` integer NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `room`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `room_queue_room` ON `room_queue` (`room_id`,`position`);
--> statement-breakpoint
-- A game night becomes what it always meant: a room with its games queued. Each night gets a
-- room of its own, not started yet, under a fresh code; the night's rows stay where they are.
-- A code that happens to be taken skips that night rather than failing the migration.
INSERT OR IGNORE INTO `room`
	(`id`, `code`, `name`, `mode`, `status`, `max_players`, `created_by`, `settings`, `created_at`, `updated_at`)
SELECT
	'night-' || `id`,
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1) ||
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1) ||
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1) ||
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1) ||
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1) ||
	substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + abs(random()) % 32, 1),
	`title`,
	'quiz',
	'created',
	9,
	`owner_id`,
	'{"maxPlayers":9}',
	`created_at` / 1000,
	`updated_at` / 1000
FROM `game_nights`;
--> statement-breakpoint
INSERT OR IGNORE INTO `room_queue` (`id`, `room_id`, `position`, `game_id`, `pack_id`, `round`, `added_at`)
SELECT
	'night-' || `rounds`.`game_night_id` || ':' || `rounds`.`position`,
	'night-' || `rounds`.`game_night_id`,
	`rounds`.`position`,
	`rounds`.`game_id`,
	`rounds`.`pack_id`,
	CASE WHEN json_valid(`rounds`.`settings`)
		THEN json_object('gameId', `rounds`.`game_id`, 'settings', json(`rounds`.`settings`))
		ELSE json_object('gameId', `rounds`.`game_id`) END,
	`nights`.`created_at`
FROM `game_night_rounds` AS `rounds`
JOIN `game_nights` AS `nights` ON `nights`.`id` = `rounds`.`game_night_id`
WHERE EXISTS (SELECT 1 FROM `room` WHERE `room`.`id` = 'night-' || `rounds`.`game_night_id`);