CREATE TABLE `dojang-core_account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dojang-core_user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `dojang-core_attendance` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	`status` text NOT NULL,
	`description` text,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "attendance_status" CHECK("dojang-core_attendance"."status" IN ('present','absent','excused'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_attendance` ON `dojang-core_attendance` (`session_id`,`person_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_audit_event` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`record_id` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dojang-core_classSession` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	`coach_id` integer NOT NULL,
	FOREIGN KEY (`coach_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "class_dates" CHECK("dojang-core_classSession"."end_time" > "dojang-core_classSession"."start_time")
);
--> statement-breakpoint
CREATE TABLE `dojang-core_classSessionGroup` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` integer NOT NULL,
	`group_id` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`group_id`) REFERENCES `dojang-core_groups`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_class_group` ON `dojang-core_classSessionGroup` (`session_id`,`group_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_groups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`name` text(200) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dojang-core_personGroup` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`personId` integer NOT NULL,
	`groupId` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`removed_at` integer,
	FOREIGN KEY (`personId`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`groupId`) REFERENCES `dojang-core_groups`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "enrollment_dates" CHECK("dojang-core_personGroup"."removed_at" >= "dojang-core_personGroup"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_active_enrollment` ON `dojang-core_personGroup` (`groupId`,`personId`) WHERE "dojang-core_personGroup"."removed_at" is null;--> statement-breakpoint
CREATE TABLE `dojang-core_persons` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`firstName` text(200) NOT NULL,
	`lastName` text(200) NOT NULL,
	`height` integer,
	`weight` integer,
	`currentRank` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`user_id` text,
	`isCoach` integer DEFAULT false NOT NULL,
	`birthDate` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `dojang-core_user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`currentRank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "positive_measurements" CHECK("dojang-core_persons"."height" > 0 AND "dojang-core_persons"."weight" > 0)
);
--> statement-breakpoint
CREATE TABLE `dojang-core_rankPromotion` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`fromRank` integer NOT NULL,
	`toRank` integer NOT NULL,
	`success` integer,
	`observations` text,
	`coachId` integer NOT NULL,
	`studentId` integer NOT NULL,
	FOREIGN KEY (`fromRank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`toRank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`coachId`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`studentId`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "different_ranks" CHECK("dojang-core_rankPromotion"."fromRank" <> "dojang-core_rankPromotion"."toRank"),
	CONSTRAINT "different_people" CHECK("dojang-core_rankPromotion"."coachId" <> "dojang-core_rankPromotion"."studentId")
);
--> statement-breakpoint
CREATE TABLE `dojang-core_rankRequirement` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`rankId` integer NOT NULL,
	`name` text(250) NOT NULL,
	`levelNeeded` integer NOT NULL,
	`isTimeRequired` integer DEFAULT false,
	FOREIGN KEY (`rankId`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "required_level_positive" CHECK("dojang-core_rankRequirement"."levelNeeded" >= 0)
);
--> statement-breakpoint
CREATE TABLE `dojang-core_rankRequirementPerson` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`requirement_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	`level` integer NOT NULL,
	FOREIGN KEY (`requirement_id`) REFERENCES `dojang-core_rankRequirement`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "progress_level" CHECK("dojang-core_rankRequirementPerson"."level" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_progress` ON `dojang-core_rankRequirementPerson` (`person_id`,`requirement_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_ranks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`name` text(250) NOT NULL,
	`prevRank` text(250),
	`nextRank` text(250)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_ranks_name_unique` ON `dojang-core_ranks` (`name`);--> statement-breakpoint
CREATE TABLE `dojang-core_session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`impersonated_by` text,
	FOREIGN KEY (`user_id`) REFERENCES `dojang-core_user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_session_token_unique` ON `dojang-core_session` (`token`);--> statement-breakpoint
CREATE TABLE `dojang-core_user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`role` text,
	`banned` integer DEFAULT false,
	`ban_reason` text,
	`ban_expires` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_user_email_unique` ON `dojang-core_user` (`email`);--> statement-breakpoint
CREATE TABLE `dojang-core_verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
