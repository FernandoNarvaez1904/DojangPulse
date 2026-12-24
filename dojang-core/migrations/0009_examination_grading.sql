CREATE TABLE `dojang-core_exam_grade` (
	`exam_id` text NOT NULL,
	`student_id` integer NOT NULL,
	`coach_id` integer NOT NULL,
	`scores` text NOT NULL,
	`weighted` integer NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	PRIMARY KEY(`exam_id`, `student_id`, `coach_id`),
	FOREIGN KEY (`exam_id`,`student_id`) REFERENCES `dojang-core_exam_candidate`(`exam_id`,`student_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`exam_id`,`coach_id`) REFERENCES `dojang-core_examiner`(`exam_id`,`coach_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "grade_range" CHECK("dojang-core_exam_grade"."weighted" BETWEEN 0 AND 10000)
);
--> statement-breakpoint
ALTER TABLE `dojang-core_fee` ADD `source` text DEFAULT 'monthly' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_fee_membership_id_period_source_unique` ON `dojang-core_fee` (`membership_id`,`period`,`source`);--> statement-breakpoint
DROP INDEX `dojang-core_fee_membership_id_period_unique`;--> statement-breakpoint
ALTER TABLE `dojang-core_exam_candidate` ADD `certificate` text;--> statement-breakpoint
ALTER TABLE `dojang-core_exam_candidate` ADD `fee_id` integer REFERENCES "dojang-core_fee"(id);--> statement-breakpoint
ALTER TABLE `dojang-core_exam_candidate` ADD `final_score` integer;--> statement-breakpoint
ALTER TABLE `dojang-core_exam_series` ADD `rubric` text;--> statement-breakpoint
ALTER TABLE `dojang-core_exam_series` ADD `fee_minor` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `dojang-core_examination` ADD `rubric` text;--> statement-breakpoint
ALTER TABLE `dojang-core_examination` ADD `fee_minor` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TRIGGER immutable_fee_source BEFORE UPDATE OF source ON "dojang-core_fee"
BEGIN
 SELECT RAISE(ABORT,'Immutable charge source');
END;
--> statement-breakpoint
CREATE TRIGGER grade_locked_insert BEFORE INSERT ON "dojang-core_exam_grade"
WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_exam_candidate" c JOIN "dojang-core_examination" e ON e.public_id=c.exam_id WHERE c.exam_id=NEW.exam_id AND c.student_id=NEW.student_id AND c.promotion_id IS NULL AND e.state='scheduled')
BEGIN
 SELECT RAISE(ABORT,'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER grade_locked_update BEFORE UPDATE ON "dojang-core_exam_grade"
BEGIN
 SELECT RAISE(ABORT,'Immutable grade');
END;
--> statement-breakpoint
CREATE TRIGGER grade_locked_delete BEFORE DELETE ON "dojang-core_exam_grade"
BEGIN
 SELECT RAISE(ABORT,'Immutable grade');
END;
