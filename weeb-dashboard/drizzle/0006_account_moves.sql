CREATE TABLE `account_moves` (
	`old_user_id` text PRIMARY KEY NOT NULL,
	`new_user_id` text NOT NULL,
	`moved_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_account_moves_new_user_id` ON `account_moves` (`new_user_id`);