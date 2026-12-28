CREATE TABLE `question_history` (
	`question_hash` text NOT NULL,
	`user_id` text NOT NULL,
	`seen_at` integer NOT NULL,
	PRIMARY KEY(`question_hash`, `user_id`)
);
