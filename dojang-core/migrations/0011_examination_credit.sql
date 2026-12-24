CREATE TABLE `dojang-core_exam_credit` (
	`promotion_id` integer NOT NULL,
	`exam_id` text NOT NULL,
	PRIMARY KEY(`promotion_id`, `exam_id`),
	FOREIGN KEY (`promotion_id`) REFERENCES `dojang-core_rankPromotion`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exam_id`) REFERENCES `dojang-core_examination`(`public_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `credited_exam` ON `dojang-core_exam_credit` (`exam_id`);
--> statement-breakpoint
CREATE TRIGGER credited_cycle BEFORE UPDATE OF date,state ON "dojang-core_examination"
WHEN (NEW.date<>OLD.date OR NEW.state='cancelled') AND EXISTS (
 SELECT 1 FROM "dojang-core_exam_credit" c WHERE c.exam_id=OLD.public_id
 AND NOT EXISTS (SELECT 1 FROM "dojang-core_promotion_correction" pc WHERE pc.promotion_id=c.promotion_id))
BEGIN
 SELECT RAISE(ABORT,'Final examination');
END;
