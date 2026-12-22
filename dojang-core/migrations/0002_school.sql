CREATE TABLE `dojang-core_classInstructor` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` integer NOT NULL,
	`coach_id` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`coach_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_classInstructor_session_id_coach_id_unique` ON `dojang-core_classInstructor` (`session_id`,`coach_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_contacts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text,
	`address` text,
	`archived_at` integer
);
--> statement-breakpoint
CREATE TABLE `dojang-core_fee` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`membership_id` integer NOT NULL,
	`period` text NOT NULL,
	`due_on` text NOT NULL,
	`amount_minor` integer NOT NULL,
	FOREIGN KEY (`membership_id`) REFERENCES `dojang-core_membership`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "fee_amount" CHECK("dojang-core_fee"."amount_minor" >= 0 AND typeof("dojang-core_fee"."amount_minor")='integer' AND "dojang-core_fee"."period" GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr("dojang-core_fee"."period",6) BETWEEN '01' AND '12')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_fee_membership_id_period_unique` ON `dojang-core_fee` (`membership_id`,`period`);--> statement-breakpoint
CREATE TABLE `dojang-core_medical` (
	`person_id` integer PRIMARY KEY NOT NULL,
	`allergies` text,
	`conditions` text,
	`instructions` text,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `dojang-core_membership` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`person_id` integer NOT NULL,
	`plan` text NOT NULL,
	`monthly_fee_minor` integer NOT NULL,
	`currency` text NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "membership_terms" CHECK("dojang-core_membership"."monthly_fee_minor" >= 0 AND "dojang-core_membership"."currency" GLOB '[A-Z][A-Z][A-Z]' AND "dojang-core_membership"."ends_on" >= "dojang-core_membership"."starts_on")
);
--> statement-breakpoint
CREATE TABLE `dojang-core_payment` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fee_id` integer NOT NULL,
	`amount_minor` integer NOT NULL,
	`method` text NOT NULL,
	`reference` text,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`fee_id`) REFERENCES `dojang-core_fee`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "payment_amount" CHECK("dojang-core_payment"."amount_minor" > 0 AND typeof("dojang-core_payment"."amount_minor")='integer')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_payment_reference_unique` ON `dojang-core_payment` (`reference`);--> statement-breakpoint
CREATE TABLE `dojang-core_personContact` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`person_id` integer NOT NULL,
	`contact_id` integer NOT NULL,
	`relationship` text NOT NULL,
	`guardian` integer DEFAULT false NOT NULL,
	`emergency` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contact_id`) REFERENCES `dojang-core_contacts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_personContact_person_id_contact_id_unique` ON `dojang-core_personContact` (`person_id`,`contact_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_registration` (
	`student_id` text PRIMARY KEY NOT NULL,
	`person_id` integer NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_student_id" CHECK(length("dojang-core_registration"."student_id")=12 AND substr("dojang-core_registration"."student_id",1,4)='JDK-' AND substr("dojang-core_registration"."student_id",5) NOT GLOB '*[^0123456789ABCDEFGHJKMNPQRSTVWXYZ]*')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_registration_person_id_unique` ON `dojang-core_registration` (`person_id`);--> statement-breakpoint
CREATE TABLE `dojang-core_competitionResult` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tournament_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	`category` text NOT NULL,
	`place` integer,
	`observations` text,
	FOREIGN KEY (`tournament_id`) REFERENCES `dojang-core_tournament`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "placement" CHECK("dojang-core_competitionResult"."place">0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_competitionResult_tournament_id_person_id_category_unique` ON `dojang-core_competitionResult` (`tournament_id`,`person_id`,`category`);--> statement-breakpoint
CREATE TABLE `dojang-core_schedule` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`coach_id` integer NOT NULL,
	`group_id` integer NOT NULL,
	`weekday` integer NOT NULL,
	`start_minute` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`timezone` text NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	`archived_at` integer,
	FOREIGN KEY (`coach_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`group_id`) REFERENCES `dojang-core_groups`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "weekly_slot" CHECK("dojang-core_schedule"."weekday" BETWEEN 1 AND 7 AND "dojang-core_schedule"."start_minute" BETWEEN 0 AND 1439 AND "dojang-core_schedule"."duration_minutes" > 0 AND "dojang-core_schedule"."ends_on" >= "dojang-core_schedule"."starts_on")
);
--> statement-breakpoint
CREATE TABLE `dojang-core_tournament` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`location` text,
	`date` text NOT NULL,
	`archived_at` integer
);
--> statement-breakpoint
ALTER TABLE `dojang-core_classSession` ADD `schedule_id` integer REFERENCES "dojang-core_schedule"(id);--> statement-breakpoint
ALTER TABLE `dojang-core_persons` ADD `phone` text;--> statement-breakpoint
ALTER TABLE `dojang-core_persons` ADD `email` text;--> statement-breakpoint
ALTER TABLE `dojang-core_persons` ADD `address` text;--> statement-breakpoint
ALTER TABLE `dojang-core_persons` ADD `photo_key` text;--> statement-breakpoint
ALTER TABLE `dojang-core_rankRequirement` ADD `unit` text DEFAULT 'level' NOT NULL;--> statement-breakpoint
ALTER TABLE `dojang-core_ranks` ADD `prevRankId` integer REFERENCES "dojang-core_ranks"(id) ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE `dojang-core_ranks` ADD `nextRankId` integer REFERENCES "dojang-core_ranks"(id) ON DELETE RESTRICT;--> statement-breakpoint
UPDATE "dojang-core_rankRequirement" SET unit='days' WHERE isTimeRequired=1;
--> statement-breakpoint
UPDATE "dojang-core_ranks" AS r SET prevRankId =
 (SELECT id FROM "dojang-core_ranks" WHERE name=r.prevRank) WHERE prevRank IS NOT NULL;
--> statement-breakpoint
UPDATE "dojang-core_ranks" AS r SET nextRankId =
 (SELECT id FROM "dojang-core_ranks" WHERE name=r.nextRank) WHERE nextRank IS NOT NULL;
--> statement-breakpoint
CREATE TABLE rank_link_check (missing INTEGER CHECK(missing=0));
--> statement-breakpoint
INSERT INTO rank_link_check SELECT count(*) FROM "dojang-core_ranks"
 WHERE (prevRank IS NOT NULL AND prevRankId IS NULL) OR (nextRank IS NOT NULL AND nextRankId IS NULL);
--> statement-breakpoint
DROP TABLE rank_link_check;
--> statement-breakpoint
ALTER TABLE "dojang-core_ranks" DROP COLUMN prevRank;
--> statement-breakpoint
ALTER TABLE "dojang-core_ranks" DROP COLUMN nextRank;
--> statement-breakpoint
INSERT INTO "dojang-core_registration"(person_id,student_id)
 SELECT id, 'JDK-' ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) FROM "dojang-core_persons" ;
--> statement-breakpoint
CREATE TRIGGER register_person AFTER INSERT ON "dojang-core_persons"
BEGIN
  INSERT INTO "dojang-core_registration"(person_id,student_id)
 SELECT id, 'JDK-' ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) ||
   substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ',1+(random() & 31),1) FROM "dojang-core_persons" WHERE id=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER registration_UPDATE BEFORE UPDATE ON "dojang-core_registration"
BEGIN
  SELECT RAISE(ABORT, 'Permanent registration');
END;
--> statement-breakpoint
CREATE TRIGGER payment_UPDATE BEFORE UPDATE ON "dojang-core_payment"
BEGIN
  SELECT RAISE(ABORT, 'Immutable payment');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_UPDATE BEFORE UPDATE ON "dojang-core_rankPromotion"
WHEN OLD.success IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER registration_DELETE BEFORE DELETE ON "dojang-core_registration"
BEGIN
  SELECT RAISE(ABORT, 'Permanent registration');
END;
--> statement-breakpoint
CREATE TRIGGER payment_DELETE BEFORE DELETE ON "dojang-core_payment"
BEGIN
  SELECT RAISE(ABORT, 'Immutable payment');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_DELETE BEFORE DELETE ON "dojang-core_rankPromotion"
WHEN OLD.success IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER schedule_INSERT BEFORE INSERT ON "dojang-core_schedule"
WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coach_id AND isCoach=1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER classInstructor_INSERT BEFORE INSERT ON "dojang-core_classInstructor"
WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coach_id AND isCoach=1 AND archived_at IS NULL) OR EXISTS(SELECT 1 FROM "dojang-core_classSession" WHERE id=NEW.session_id AND coach_id=NEW.coach_id)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER units_INSERT BEFORE INSERT ON "dojang-core_rankRequirement"
WHEN NEW.unit NOT IN ('level','days','months','minutes','classes','repetitions') OR coalesce(NEW.isTimeRequired,0) <> (NEW.unit IN ('days','months','minutes'))
BEGIN
  SELECT RAISE(ABORT, 'Invalid unit');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_apply_INSERT AFTER INSERT ON "dojang-core_rankPromotion"
WHEN NEW.success=1
BEGIN
  UPDATE "dojang-core_persons" SET currentRank=NEW.toRank
  WHERE id=NEW.studentId AND currentRank=NEW.fromRank AND archived_at IS NULL
    AND EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE id=NEW.toRank AND archived_at IS NULL)
    AND EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coachId AND isCoach=1 AND archived_at IS NULL);
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Invalid promotion') END;
END;
--> statement-breakpoint
CREATE TRIGGER schedule_UPDATE BEFORE UPDATE ON "dojang-core_schedule"
WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coach_id AND isCoach=1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER classInstructor_UPDATE BEFORE UPDATE ON "dojang-core_classInstructor"
WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coach_id AND isCoach=1 AND archived_at IS NULL) OR EXISTS(SELECT 1 FROM "dojang-core_classSession" WHERE id=NEW.session_id AND coach_id=NEW.coach_id)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER units_UPDATE BEFORE UPDATE ON "dojang-core_rankRequirement"
WHEN NEW.unit NOT IN ('level','days','months','minutes','classes','repetitions') OR coalesce(NEW.isTimeRequired,0) <> (NEW.unit IN ('days','months','minutes'))
BEGIN
  SELECT RAISE(ABORT, 'Invalid unit');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_apply_UPDATE AFTER UPDATE ON "dojang-core_rankPromotion"
WHEN NEW.success=1
BEGIN
  UPDATE "dojang-core_persons" SET currentRank=NEW.toRank
  WHERE id=NEW.studentId AND currentRank=NEW.fromRank AND archived_at IS NULL
    AND EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE id=NEW.toRank AND archived_at IS NULL)
    AND EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coachId AND isCoach=1 AND archived_at IS NULL);
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Invalid promotion') END;
END;
--> statement-breakpoint
CREATE TRIGGER primary_coach BEFORE UPDATE OF coach_id ON "dojang-core_classSession"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classInstructor" WHERE session_id=NEW.id AND coach_id=NEW.coach_id)
BEGIN
  SELECT RAISE(ABORT, 'Duplicate instructor');
END;
--> statement-breakpoint
CREATE TRIGGER payment_balance BEFORE INSERT ON "dojang-core_payment"
WHEN NEW.amount_minor + (SELECT coalesce(sum(amount_minor),0) FROM "dojang-core_payment" WHERE fee_id=NEW.fee_id)
 > (SELECT amount_minor FROM "dojang-core_fee" WHERE id=NEW.fee_id)
BEGIN
  SELECT RAISE(ABORT, 'Overpayment');
END;
--> statement-breakpoint
CREATE TRIGGER paid_fee BEFORE UPDATE ON "dojang-core_fee"
WHEN EXISTS(SELECT 1 FROM "dojang-core_payment" WHERE fee_id=OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'Paid fee locked');
END;
--> statement-breakpoint
CREATE TRIGGER billing_terms BEFORE UPDATE OF currency,person_id ON "dojang-core_membership"
WHEN EXISTS(SELECT 1 FROM "dojang-core_fee" WHERE membership_id=OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'Invoiced membership');
END;
--> statement-breakpoint
CREATE TRIGGER audit_persons_INSERT AFTER INSERT ON "dojang-core_persons"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','persons.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_persons_UPDATE AFTER UPDATE ON "dojang-core_persons"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','persons.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_persons_DELETE AFTER DELETE ON "dojang-core_persons"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','persons.delete',OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_attendance_INSERT AFTER INSERT ON "dojang-core_attendance"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','attendance.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_attendance_UPDATE AFTER UPDATE ON "dojang-core_attendance"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','attendance.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_attendance_DELETE AFTER DELETE ON "dojang-core_attendance"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','attendance.delete',OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_rankPromotion_INSERT AFTER INSERT ON "dojang-core_rankPromotion"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','rankPromotion.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_rankPromotion_UPDATE AFTER UPDATE ON "dojang-core_rankPromotion"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','rankPromotion.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_rankPromotion_DELETE AFTER DELETE ON "dojang-core_rankPromotion"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','rankPromotion.delete',OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_payment_INSERT AFTER INSERT ON "dojang-core_payment"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','payment.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_membership_INSERT AFTER INSERT ON "dojang-core_membership"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','membership.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_membership_UPDATE AFTER UPDATE ON "dojang-core_membership"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','membership.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_membership_DELETE AFTER DELETE ON "dojang-core_membership"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','membership.delete',OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_fee_INSERT AFTER INSERT ON "dojang-core_fee"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','fee.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_fee_UPDATE AFTER UPDATE ON "dojang-core_fee"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','fee.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_fee_DELETE AFTER DELETE ON "dojang-core_fee"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','fee.delete',OLD.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_medical_INSERT AFTER INSERT ON "dojang-core_medical"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','medical.insert',NEW.person_id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_medical_UPDATE AFTER UPDATE ON "dojang-core_medical"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','medical.update',NEW.person_id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_medical_DELETE AFTER DELETE ON "dojang-core_medical"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','medical.delete',OLD.person_id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_personGroup_INSERT AFTER INSERT ON "dojang-core_personGroup"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','personGroup.insert',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_personGroup_UPDATE AFTER UPDATE ON "dojang-core_personGroup"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','personGroup.update',NEW.id);
END;
--> statement-breakpoint
CREATE TRIGGER audit_personGroup_DELETE AFTER DELETE ON "dojang-core_personGroup"
BEGIN
  INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id)
  VALUES ('system','personGroup.delete',OLD.id);
END;
--> statement-breakpoint
