CREATE TABLE `dojang-core_exam_candidate` (
	`exam_id` text NOT NULL,
	`student_id` integer NOT NULL,
	`from_rank` integer NOT NULL,
	`to_rank` integer NOT NULL,
	`promotion_id` integer,
	PRIMARY KEY(`exam_id`, `student_id`),
	FOREIGN KEY (`exam_id`) REFERENCES `dojang-core_examination`(`public_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`promotion_id`) REFERENCES `dojang-core_rankPromotion`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exam_candidate_transition" CHECK("dojang-core_exam_candidate"."from_rank" <> "dojang-core_exam_candidate"."to_rank")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_exam_candidate_promotion_id_unique` ON `dojang-core_exam_candidate` (`promotion_id`);--> statement-breakpoint
CREATE INDEX `exam_by_student` ON `dojang-core_exam_candidate` (`student_id`,`exam_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_exam_rule` (
	`from_rank` integer NOT NULL,
	`to_rank` integer NOT NULL,
	`minimum_cycles` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	PRIMARY KEY(`from_rank`, `to_rank`),
	FOREIGN KEY (`from_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exam_rule_transition" CHECK("dojang-core_exam_rule"."from_rank" <> "dojang-core_exam_rule"."to_rank" AND "dojang-core_exam_rule"."minimum_cycles" BETWEEN 0 AND 120)
);
--> statement-breakpoint
CREATE TABLE `dojang-core_exam_series` (
	`public_id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`first_date` text NOT NULL,
	`interval_months` integer NOT NULL,
	`end_date` text,
	`revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "exam_interval" CHECK("dojang-core_exam_series"."interval_months" BETWEEN 1 AND 36),
	CONSTRAINT "exam_period" CHECK("dojang-core_exam_series"."end_date" IS NULL OR "dojang-core_exam_series"."end_date" >= "dojang-core_exam_series"."first_date")
);
--> statement-breakpoint
CREATE TABLE `dojang-core_examination` (
	`public_id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`series_id` text,
	`cycle` integer,
	`date` text NOT NULL,
	`state` text DEFAULT 'scheduled' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `dojang-core_exam_series`(`public_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exam_position" CHECK(("dojang-core_examination"."series_id" IS NULL AND "dojang-core_examination"."cycle" IS NULL) OR ("dojang-core_examination"."series_id" IS NOT NULL AND "dojang-core_examination"."cycle" IS NOT NULL AND "dojang-core_examination"."cycle">0)),
	CONSTRAINT "exam_state" CHECK("dojang-core_examination"."state" IN ('scheduled','completed','cancelled'))
);
--> statement-breakpoint
CREATE INDEX `exam_calendar` ON `dojang-core_examination` (`date`,`state`);--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_examination_series_id_cycle_unique` ON `dojang-core_examination` (`series_id`,`cycle`);--> statement-breakpoint
CREATE TABLE `dojang-core_examiner` (
	`exam_id` text NOT NULL,
	`coach_id` integer NOT NULL,
	PRIMARY KEY(`exam_id`, `coach_id`),
	FOREIGN KEY (`exam_id`) REFERENCES `dojang-core_examination`(`public_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`coach_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE TRIGGER exam_final_update BEFORE UPDATE ON "dojang-core_exam_candidate"
WHEN OLD.promotion_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT,'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER exam_final_delete BEFORE DELETE ON "dojang-core_exam_candidate"
WHEN OLD.promotion_id IS NOT NULL
BEGIN
  SELECT RAISE(ABORT,'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER exam_closed BEFORE UPDATE ON "dojang-core_examination"
WHEN OLD.state <> 'scheduled'
BEGIN
  SELECT RAISE(ABORT,'Final examination');
END;
