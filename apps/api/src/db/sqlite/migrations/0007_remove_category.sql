DROP INDEX `categories_user_kind_name`;--> statement-breakpoint
ALTER TABLE `categories` ADD `is_default` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `categories` ADD `deleted_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `categories_user_kind_name` ON `categories` (`user_id`,`kind`,lower("name")) WHERE "categories"."deleted_at" is null;--> statement-breakpoint
-- Added by hand: users from before this change already have the default categories.
UPDATE categories SET is_default = 1 WHERE
  (kind = 'expense' AND name IN ('อาหาร', 'เดินทาง', 'ของใช้', 'บ้านและบิล', 'บันเทิง', 'สุขภาพ'))
  OR (kind = 'income' AND name IN ('เงินเดือน', 'รายได้เสริม'));
