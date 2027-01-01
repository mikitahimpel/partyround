CREATE TABLE `used_questions` (
	`scope` text NOT NULL,
	`question_key` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`theme` text,
	`source` text NOT NULL,
	`seen_at` integer NOT NULL,
	PRIMARY KEY(`scope`, `question_key`)
);
--> statement-breakpoint
CREATE INDEX `used_questions_recent` ON `used_questions` (`scope`,`seen_at`);