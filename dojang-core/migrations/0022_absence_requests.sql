CREATE TABLE `dojang-core_absence_request` (
	`session_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	`reason` text NOT NULL,
	`requested_by` text NOT NULL,
	`requested_at` integer NOT NULL,
	`decision` text,
	`reviewed_by` text,
	`reviewed_at` integer,
	PRIMARY KEY(`session_id`, `person_id`),
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_absence_decision" CHECK("dojang-core_absence_request"."decision" IN ('excused','absent'))
);
