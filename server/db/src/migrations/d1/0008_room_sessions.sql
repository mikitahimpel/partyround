CREATE TABLE `room_session` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`position` integer NOT NULL,
	`game_id` text NOT NULL,
	`pack_id` text,
	`pack` text,
	`round` text,
	`night_index` integer,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	FOREIGN KEY (`room_id`) REFERENCES `room`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `room_session_position` ON `room_session` (`room_id`,`position`);--> statement-breakpoint
ALTER TABLE `room` ADD `current_session_id` text;--> statement-breakpoint
-- Every room so far played its games one at a time, so its sessions are read from what it
-- kept. A room on a game night played the night's games up to the one it is on; when each of
-- those ended was not kept, so the room's last update stands in for it. Unreadable JSON reads
-- as no night and no pack rather than failing the migration.
INSERT INTO `room_session`
	(`id`, `room_id`, `position`, `game_id`, `pack_id`, `pack`, `night_index`, `started_at`, `ended_at`)
WITH `planned` AS (
	SELECT `room`.*, CASE WHEN json_valid(`plan`) THEN json_extract(`plan`, '$._tag') END AS `tag`
	FROM `room`
), `night` AS (
	SELECT `planned`.*, CASE `tag`
		WHEN 'Playing' THEN json_extract(`plan`, '$.index')
		ELSE json_array_length(`plan`, '$.night.games') - 1
	END AS `current`
	FROM `planned` WHERE `tag` IN ('Playing', 'Finished')
)
SELECT
	`night`.`id` || ':' || `games`.`key`,
	`night`.`id`,
	`games`.`key`,
	json_extract(`games`.`value`, '$.gameId'),
	json_extract(`games`.`value`, '$.packId'),
	CASE WHEN `games`.`key` = `night`.`current` AND json_valid(`night`.`settings`)
		AND json_extract(`night`.`settings`, '$.pack.packId') = json_extract(`games`.`value`, '$.packId')
		THEN json_extract(`night`.`settings`, '$.pack') END,
	`games`.`key`,
	`night`.`created_at` * 1000,
	CASE WHEN `games`.`key` < `night`.`current` OR `night`.`status` IN ('completed', 'archived')
		THEN `night`.`updated_at` * 1000 END
FROM `night`, json_each(`night`.`plan`, '$.night.games') AS `games`
WHERE `games`.`key` <= `night`.`current`;
--> statement-breakpoint
INSERT INTO `room_session`
	(`id`, `room_id`, `position`, `game_id`, `pack_id`, `pack`, `started_at`, `ended_at`)
SELECT
	`id` || ':0',
	`id`,
	0,
	`mode`,
	CASE WHEN json_valid(`settings`) THEN json_extract(`settings`, '$.pack.packId') END,
	CASE WHEN json_valid(`settings`) THEN json_extract(`settings`, '$.pack') END,
	`created_at` * 1000,
	CASE WHEN `status` IN ('completed', 'archived') THEN `updated_at` * 1000 END
FROM `room`
WHERE `id` NOT IN (SELECT `room_id` FROM `room_session`);
--> statement-breakpoint
UPDATE `room` SET `current_session_id` = (
	SELECT `id` FROM `room_session`
	WHERE `room_session`.`room_id` = `room`.`id`
	ORDER BY `position` DESC LIMIT 1
)
WHERE `current_session_id` IS NULL;
