-- Guest joins now use signed, expiring tokens and no longer need Better Auth rows.
-- Mark legacy rows before removing their durable credentials and orphaned users.
UPDATE `user`
SET `is_guest` = 1
WHERE `email` GLOB 'guest-*@partyround.local';
--> statement-breakpoint
DELETE FROM `session`
WHERE `user_id` IN (SELECT `id` FROM `user` WHERE `is_guest` = 1);
--> statement-breakpoint
DELETE FROM `account`
WHERE `user_id` IN (SELECT `id` FROM `user` WHERE `is_guest` = 1);
--> statement-breakpoint
DELETE FROM `question_history`
WHERE `user_id` IN (SELECT `id` FROM `user` WHERE `is_guest` = 1);
--> statement-breakpoint
DELETE FROM `verification`
WHERE `identifier` GLOB 'guest-*@partyround.local';
--> statement-breakpoint
DELETE FROM `user`
WHERE `is_guest` = 1
  AND NOT EXISTS (
    SELECT 1 FROM `room` WHERE `room`.`created_by` = `user`.`id`
  );
