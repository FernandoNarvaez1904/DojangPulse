CREATE TABLE `dojang-core_badge` (
	`public_id` text PRIMARY KEY NOT NULL,
	`milestone_id` text NOT NULL,
	`student_id` integer NOT NULL,
	`period_start` text NOT NULL,
	`period_end` text NOT NULL,
	`scope` text NOT NULL,
	`value` integer NOT NULL,
	`actor` text NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`milestone_id`) REFERENCES `dojang-core_milestone`(`public_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "badge_period" CHECK("dojang-core_badge"."period_start" <= "dojang-core_badge"."period_end")
);
--> statement-breakpoint
CREATE INDEX `student_badges` ON `dojang-core_badge` (`student_id`,`recorded_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_badge_milestone_id_student_id_scope_unique` ON `dojang-core_badge` (`milestone_id`,`student_id`,`scope`);--> statement-breakpoint
CREATE TABLE `dojang-core_badge_revocation` (
	`badge_id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`reason` text NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`badge_id`) REFERENCES `dojang-core_badge`(`public_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `dojang-core_milestone` (
	`public_id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`metric` text NOT NULL,
	`target` integer NOT NULL,
	`requirement_id` integer,
	`window` text NOT NULL,
	`length` integer NOT NULL,
	`starts_on` text NOT NULL,
	`repeatable` integer NOT NULL,
	`processed_through` text,
	`archived_at` integer,
	FOREIGN KEY (`requirement_id`) REFERENCES `dojang-core_rankRequirement`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "milestone_bounds" CHECK("dojang-core_milestone"."target">0 AND "dojang-core_milestone"."length">0 AND "dojang-core_milestone"."window" IN ('days','months','cycles')),
	CONSTRAINT "milestone_metric" CHECK("dojang-core_milestone"."metric" IN ('attendancePercent','classes','minutes','level','repetitions','passedExams','manual'))
);

--> statement-breakpoint
CREATE TRIGGER badge_update BEFORE UPDATE ON "dojang-core_badge" BEGIN SELECT RAISE(ABORT,'Immutable badge'); END;
--> statement-breakpoint
CREATE TRIGGER badge_delete BEFORE DELETE ON "dojang-core_badge" BEGIN SELECT RAISE(ABORT,'Immutable badge'); END;
--> statement-breakpoint
CREATE TRIGGER badge_revocation_update BEFORE UPDATE ON "dojang-core_badge_revocation" BEGIN SELECT RAISE(ABORT,'Immutable badge'); END;
--> statement-breakpoint
CREATE TRIGGER badge_revocation_delete BEFORE DELETE ON "dojang-core_badge_revocation" BEGIN SELECT RAISE(ABORT,'Immutable badge'); END;
--> statement-breakpoint
CREATE INDEX exam_history_lookup ON "dojang-core_rankPromotion"(studentId,success,recorded_at);
--> statement-breakpoint
CREATE INDEX milestone_progress_lookup ON "dojang-core_progress_history"(person_id,requirement_id,recorded_at);
