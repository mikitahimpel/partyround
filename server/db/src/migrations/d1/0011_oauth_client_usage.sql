CREATE TABLE `oauth_client_usage` (
	`user_id` text NOT NULL,
	`client_id` text NOT NULL,
	`last_used_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `client_id`)
);
