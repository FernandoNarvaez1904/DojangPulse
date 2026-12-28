-- Remove only the retired role from multi-role accounts.
DELETE FROM "dojang-core_session" WHERE user_id IN (SELECT id FROM "dojang-core_user" WHERE instr(','||role||',',',coach,')>0);
--> statement-breakpoint
UPDATE "dojang-core_user" SET role=coalesce(nullif(trim(replace(','||role||',',',coach,',','),','),''),'user') WHERE instr(','||role||',',',coach,')>0;
--> statement-breakpoint
DELETE FROM "dojang-core_outbox_event" WHERE kind='email.invitation' AND id IN (SELECT id FROM "dojang-core_invitation" WHERE role='coach');
--> statement-breakpoint
DELETE FROM "dojang-core_invitation" WHERE role='coach';
--> statement-breakpoint
DELETE FROM "dojang-core_permission_grant" WHERE permission='promotions.approve' OR permission LIKE '%instructor%' OR permission LIKE '%examiner%' OR permission IN ('deny:classes.getAssignments','deny:me.getClasses');
--> statement-breakpoint
-- Retire former staff records while preserving permanent JDK codes and history.
UPDATE "dojang-core_persons" SET archived_at=coalesce(archived_at,unixepoch()*1000), user_id=NULL,card_token=NULL WHERE isCoach=1 AND NOT EXISTS (SELECT 1 FROM "dojang-core_user" u WHERE u.id="dojang-core_persons".user_id AND instr(','||u.role||',',',student,')>0);
--> statement-breakpoint
DROP TRIGGER "classSession_coach_insert";
--> statement-breakpoint
DROP TRIGGER "classSession_coach_update";
--> statement-breakpoint
DROP TRIGGER "rankPromotion_coach_insert";
--> statement-breakpoint
DROP TRIGGER "rankPromotion_coach_update";
--> statement-breakpoint
DROP TRIGGER "promotion_DELETE";
--> statement-breakpoint
DROP TRIGGER "schedule_INSERT";
--> statement-breakpoint
DROP TRIGGER "classInstructor_INSERT";
--> statement-breakpoint
DROP TRIGGER "promotion_apply_INSERT";
--> statement-breakpoint
DROP TRIGGER "schedule_UPDATE";
--> statement-breakpoint
DROP TRIGGER "classInstructor_UPDATE";
--> statement-breakpoint
DROP TRIGGER "primary_coach";
--> statement-breakpoint
DROP TRIGGER "promotion_UPDATE";
--> statement-breakpoint
DROP TRIGGER "promotion_apply_UPDATE";
--> statement-breakpoint
DROP TRIGGER "schedule_public_default";
--> statement-breakpoint
DROP TRIGGER "classSession_public_default";
--> statement-breakpoint
DROP TRIGGER "rankPromotion_public_default";
--> statement-breakpoint
DROP TRIGGER "attendance_revision_UPDATE";
--> statement-breakpoint
DROP TRIGGER "attendance_revision_DELETE";
--> statement-breakpoint
DROP TRIGGER "no_coach_overlap";
--> statement-breakpoint
DROP TRIGGER "no_group_overlap";
--> statement-breakpoint
DROP TRIGGER "no_assistant_overlap";
--> statement-breakpoint
DROP TRIGGER "no_reschedule_overlap";
--> statement-breakpoint
DROP TRIGGER "schedule_permanent_id";
--> statement-breakpoint
DROP TRIGGER "classSession_permanent_id";
--> statement-breakpoint
DROP TRIGGER "rankPromotion_permanent_id";
--> statement-breakpoint
DROP TRIGGER "feed_attendance_INSERT";
--> statement-breakpoint
DROP TRIGGER "feed_attendance_UPDATE";
--> statement-breakpoint
DROP TRIGGER "feed_attendance_DELETE";
--> statement-breakpoint
DROP TRIGGER "feed_class_roster_INSERT";
--> statement-breakpoint
DROP TRIGGER "feed_class_roster_DELETE";
--> statement-breakpoint
DROP TRIGGER "exam_final_update";
--> statement-breakpoint
DROP TRIGGER "exam_final_delete";
--> statement-breakpoint
DROP TRIGGER "grade_locked_insert";
--> statement-breakpoint
DROP TRIGGER "grade_locked_update";
--> statement-breakpoint
DROP TRIGGER "grade_locked_delete";
--> statement-breakpoint
DROP TRIGGER "credited_cycle";
--> statement-breakpoint
DROP TRIGGER "fixed_path_rankPromotion_INSERT";
--> statement-breakpoint
DROP TRIGGER "fixed_path_exam_candidate_INSERT";
--> statement-breakpoint
DROP TRIGGER "fixed_path_exam_candidate_UPDATE";
--> statement-breakpoint
DROP TRIGGER "feed_classSession_UPDATE";
--> statement-breakpoint
DROP TRIGGER "attendance_staff_mark";
--> statement-breakpoint
DROP TRIGGER "attendance_method_fixed";
--> statement-breakpoint
DROP TRIGGER "retire_card";
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" DROP COLUMN isCoach;
--> statement-breakpoint
-- Preserve dependent records, including attendance feeds, across table replacement.
CREATE TABLE "_saved_sequences" AS SELECT name,seq FROM sqlite_sequence WHERE name IN ('dojang-core_rankPromotion','dojang-core_schedule','dojang-core_promotion_correction','dojang-core_exam_candidate','dojang-core_exam_credit','dojang-core_classSession','dojang-core_exam_grade','dojang-core_attendance','dojang-core_classSessionGroup','dojang-core_class_roster','dojang-core_schedule_exception','dojang-core_attendance_feed','dojang-core_attendance_revision');
--> statement-breakpoint
CREATE TABLE "save_dojang-core_rankPromotion" AS SELECT "id","recorded_at","fromRank","toRank","success","observations","studentId","public_id" FROM "dojang-core_rankPromotion";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_schedule" AS SELECT "id","group_id","weekday","start_minute","duration_minutes","timezone","starts_on","ends_on","archived_at","public_id" FROM "dojang-core_schedule";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_promotion_correction" AS SELECT "id","promotion_id","actor","reason","recorded_at" FROM "dojang-core_promotion_correction";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_exam_candidate" AS SELECT "exam_id","student_id","from_rank","to_rank","promotion_id",json_remove(certificate,'$.examiner') AS certificate,"final_score" FROM "dojang-core_exam_candidate";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_exam_credit" AS SELECT "promotion_id","exam_id" FROM "dojang-core_exam_credit";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_classSession" AS SELECT "id","archived_at","start_time","end_time","schedule_id","public_id","state","reason","revision" FROM "dojang-core_classSession";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_exam_grade" AS SELECT "exam_id","student_id",row_number() OVER(PARTITION BY exam_id,student_id ORDER BY recorded_at,coach_id) AS sequence,"scores","weighted","recorded_at" FROM "dojang-core_exam_grade";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_attendance" AS SELECT "id","session_id","person_id","status","description","recorded_at","method","recorded_by","revision" FROM "dojang-core_attendance";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_classSessionGroup" AS SELECT "id","session_id","group_id" FROM "dojang-core_classSessionGroup";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_class_roster" AS SELECT "session_id","person_id" FROM "dojang-core_class_roster";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_schedule_exception" AS SELECT "session_id","original_start","reason" FROM "dojang-core_schedule_exception";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_attendance_feed" AS SELECT "session_id","revision" FROM "dojang-core_attendance_feed";
--> statement-breakpoint
CREATE TABLE "save_dojang-core_attendance_revision" AS SELECT "id","attendance_id","previous","current","actor","reason","recorded_at" FROM "dojang-core_attendance_revision";
--> statement-breakpoint
DROP TABLE "dojang-core_attendance_revision";
--> statement-breakpoint
DROP TABLE "dojang-core_attendance_feed";
--> statement-breakpoint
DROP TABLE "dojang-core_schedule_exception";
--> statement-breakpoint
DROP TABLE "dojang-core_class_roster";
--> statement-breakpoint
DROP TABLE "dojang-core_classInstructor";
--> statement-breakpoint
DROP TABLE "dojang-core_classSessionGroup";
--> statement-breakpoint
DROP TABLE "dojang-core_attendance";
--> statement-breakpoint
DROP TABLE "dojang-core_exam_grade";
--> statement-breakpoint
DROP TABLE "dojang-core_classSession";
--> statement-breakpoint
DROP TABLE "dojang-core_exam_credit";
--> statement-breakpoint
DROP TABLE "dojang-core_exam_candidate";
--> statement-breakpoint
DROP TABLE "dojang-core_promotion_correction";
--> statement-breakpoint
DROP TABLE "dojang-core_examiner";
--> statement-breakpoint
DROP TABLE "dojang-core_schedule";
--> statement-breakpoint
DROP TABLE "dojang-core_rankPromotion";
--> statement-breakpoint
CREATE TABLE `dojang-core_rankPromotion` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`fromRank` integer NOT NULL,
	`toRank` integer NOT NULL,
	`success` integer,
	`observations` text,

	`studentId` integer NOT NULL, public_id TEXT,
	FOREIGN KEY (`fromRank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`toRank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`studentId`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "different_ranks" CHECK("dojang-core_rankPromotion"."fromRank" <> "dojang-core_rankPromotion"."toRank")
);
--> statement-breakpoint
CREATE UNIQUE INDEX rankPromotion_public ON "dojang-core_rankPromotion"(public_id);
--> statement-breakpoint
CREATE INDEX exam_history_lookup ON "dojang-core_rankPromotion"(studentId,success,recorded_at);
--> statement-breakpoint
INSERT INTO "dojang-core_rankPromotion" SELECT * FROM "save_dojang-core_rankPromotion";
--> statement-breakpoint
DROP TABLE "save_dojang-core_rankPromotion";
--> statement-breakpoint
CREATE TABLE `dojang-core_schedule` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,

	`group_id` integer NOT NULL,
	`weekday` integer NOT NULL,
	`start_minute` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`timezone` text NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	`archived_at` integer, public_id TEXT,
	FOREIGN KEY (`group_id`) REFERENCES `dojang-core_groups`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "weekly_slot" CHECK("dojang-core_schedule"."weekday" BETWEEN 1 AND 7 AND "dojang-core_schedule"."start_minute" BETWEEN 0 AND 1439 AND "dojang-core_schedule"."duration_minutes" > 0 AND "dojang-core_schedule"."ends_on" >= "dojang-core_schedule"."starts_on")
);
--> statement-breakpoint
CREATE UNIQUE INDEX schedule_public ON "dojang-core_schedule"(public_id);
--> statement-breakpoint
INSERT INTO "dojang-core_schedule" SELECT * FROM "save_dojang-core_schedule";
--> statement-breakpoint
DROP TABLE "save_dojang-core_schedule";
--> statement-breakpoint
CREATE TABLE "dojang-core_promotion_correction"(id INTEGER PRIMARY KEY,promotion_id INTEGER NOT NULL UNIQUE REFERENCES "dojang-core_rankPromotion"(id),actor TEXT NOT NULL,reason TEXT NOT NULL,recorded_at INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO "dojang-core_promotion_correction" SELECT * FROM "save_dojang-core_promotion_correction";
--> statement-breakpoint
DROP TABLE "save_dojang-core_promotion_correction";
--> statement-breakpoint
CREATE TABLE `dojang-core_exam_candidate` (
	`exam_id` text NOT NULL,
	`student_id` integer NOT NULL,
	`from_rank` integer NOT NULL,
	`to_rank` integer NOT NULL,
	`promotion_id` integer, `certificate` text, `final_score` integer,
	PRIMARY KEY(`exam_id`, `student_id`),
	FOREIGN KEY (`exam_id`) REFERENCES `dojang-core_examination`(`public_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_rank`) REFERENCES `dojang-core_ranks`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`promotion_id`) REFERENCES `dojang-core_rankPromotion`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "exam_candidate_transition" CHECK("dojang-core_exam_candidate"."from_rank" <> "dojang-core_exam_candidate"."to_rank")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dojang-core_exam_candidate_promotion_id_unique` ON `dojang-core_exam_candidate` (`promotion_id`);
--> statement-breakpoint
CREATE INDEX `exam_by_student` ON `dojang-core_exam_candidate` (`student_id`,`exam_id`);
--> statement-breakpoint
INSERT INTO "dojang-core_exam_candidate" SELECT * FROM "save_dojang-core_exam_candidate";
--> statement-breakpoint
DROP TABLE "save_dojang-core_exam_candidate";
--> statement-breakpoint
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
INSERT INTO "dojang-core_exam_credit" SELECT * FROM "save_dojang-core_exam_credit";
--> statement-breakpoint
DROP TABLE "save_dojang-core_exam_credit";
--> statement-breakpoint
CREATE TABLE `dojang-core_classSession` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`archived_at` integer,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	 `schedule_id` integer REFERENCES "dojang-core_schedule"(id), public_id TEXT, state TEXT NOT NULL DEFAULT 'scheduled' CHECK(state IN ('scheduled','active','completed','cancelled')), reason TEXT, `revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "class_dates" CHECK("dojang-core_classSession"."end_time" > "dojang-core_classSession"."start_time")
);
--> statement-breakpoint
CREATE UNIQUE INDEX classSession_public ON "dojang-core_classSession"(public_id);
--> statement-breakpoint
CREATE UNIQUE INDEX schedule_occurrence ON "dojang-core_classSession"(schedule_id,start_time) WHERE schedule_id IS NOT NULL;
--> statement-breakpoint
CREATE INDEX classSession_lookup ON "dojang-core_classSession"(start_time);
--> statement-breakpoint
INSERT INTO "dojang-core_classSession" SELECT * FROM "save_dojang-core_classSession";
--> statement-breakpoint
DROP TABLE "save_dojang-core_classSession";
--> statement-breakpoint
CREATE TABLE `dojang-core_exam_grade` (
	`exam_id` text NOT NULL,
	`student_id` integer NOT NULL,
	sequence integer DEFAULT 1 NOT NULL,
	`scores` text NOT NULL,
	`weighted` integer NOT NULL,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	PRIMARY KEY(`exam_id`, `student_id`, sequence),
	FOREIGN KEY (`exam_id`,`student_id`) REFERENCES `dojang-core_exam_candidate`(`exam_id`,`student_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "grade_range" CHECK("dojang-core_exam_grade"."weighted" BETWEEN 0 AND 10000)
);
--> statement-breakpoint
INSERT INTO "dojang-core_exam_grade" SELECT * FROM "save_dojang-core_exam_grade";
--> statement-breakpoint
DROP TABLE "save_dojang-core_exam_grade";
--> statement-breakpoint
CREATE TABLE `dojang-core_attendance` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` integer NOT NULL,
	`person_id` integer NOT NULL,
	`status` text NOT NULL,
	`description` text,
	`recorded_at` integer DEFAULT (unixepoch() * 1000) NOT NULL, method TEXT NOT NULL DEFAULT 'manual', recorded_by TEXT, revision INTEGER NOT NULL DEFAULT 1,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`person_id`) REFERENCES `dojang-core_persons`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "attendance_status" CHECK("dojang-core_attendance"."status" IN ('present','absent','excused'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_attendance` ON `dojang-core_attendance` (`session_id`,`person_id`);
--> statement-breakpoint
CREATE INDEX attendance_lookup ON "dojang-core_attendance"(person_id,session_id);
--> statement-breakpoint
INSERT INTO "dojang-core_attendance" SELECT * FROM "save_dojang-core_attendance";
--> statement-breakpoint
DROP TABLE "save_dojang-core_attendance";
--> statement-breakpoint
CREATE TABLE `dojang-core_classSessionGroup` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` integer NOT NULL,
	`group_id` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`group_id`) REFERENCES `dojang-core_groups`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_class_group` ON `dojang-core_classSessionGroup` (`session_id`,`group_id`);
--> statement-breakpoint
INSERT INTO "dojang-core_classSessionGroup" SELECT * FROM "save_dojang-core_classSessionGroup";
--> statement-breakpoint
DROP TABLE "save_dojang-core_classSessionGroup";
--> statement-breakpoint
CREATE TABLE "dojang-core_class_roster" (session_id INTEGER REFERENCES "dojang-core_classSession"(id),person_id INTEGER REFERENCES "dojang-core_persons"(id),PRIMARY KEY(session_id,person_id));
--> statement-breakpoint
INSERT INTO "dojang-core_class_roster" SELECT * FROM "save_dojang-core_class_roster";
--> statement-breakpoint
DROP TABLE "save_dojang-core_class_roster";
--> statement-breakpoint
CREATE TABLE "dojang-core_schedule_exception"(session_id INTEGER PRIMARY KEY REFERENCES "dojang-core_classSession"(id),original_start INTEGER NOT NULL,reason TEXT NOT NULL);
--> statement-breakpoint
INSERT INTO "dojang-core_schedule_exception" SELECT * FROM "save_dojang-core_schedule_exception";
--> statement-breakpoint
DROP TABLE "save_dojang-core_schedule_exception";
--> statement-breakpoint
CREATE TABLE `dojang-core_attendance_feed` (
	`session_id` integer PRIMARY KEY NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO "dojang-core_attendance_feed" SELECT * FROM "save_dojang-core_attendance_feed";
--> statement-breakpoint
DROP TABLE "save_dojang-core_attendance_feed";
--> statement-breakpoint
CREATE TABLE "dojang-core_attendance_revision" (id INTEGER PRIMARY KEY, attendance_id INTEGER REFERENCES "dojang-core_attendance"(id), previous TEXT, current TEXT, actor TEXT, reason TEXT, recorded_at INTEGER);
--> statement-breakpoint
INSERT INTO "dojang-core_attendance_revision" SELECT * FROM "save_dojang-core_attendance_revision";
--> statement-breakpoint
DROP TABLE "save_dojang-core_attendance_revision";
--> statement-breakpoint
DELETE FROM sqlite_sequence WHERE name IN (SELECT name FROM "_saved_sequences");
--> statement-breakpoint
INSERT INTO sqlite_sequence SELECT name,seq FROM "_saved_sequences";
--> statement-breakpoint
DROP TABLE "_saved_sequences";
--> statement-breakpoint
CREATE TRIGGER promotion_DELETE BEFORE DELETE ON "dojang-core_rankPromotion"
WHEN OLD.success IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_apply_INSERT AFTER INSERT ON "dojang-core_rankPromotion"
WHEN NEW.success=1
BEGIN
  UPDATE "dojang-core_persons" SET currentRank=NEW.toRank
  WHERE id=NEW.studentId AND currentRank=NEW.fromRank AND archived_at IS NULL
    AND EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE id=NEW.toRank AND archived_at IS NULL);
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Invalid promotion') END;
END;
--> statement-breakpoint
CREATE TRIGGER promotion_UPDATE BEFORE UPDATE OF id,recorded_at,fromRank,toRank,success,observations,studentId ON "dojang-core_rankPromotion"
WHEN OLD.success IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER promotion_apply_UPDATE AFTER UPDATE OF success ON "dojang-core_rankPromotion"
WHEN NEW.success=1
BEGIN
  UPDATE "dojang-core_persons" SET currentRank=NEW.toRank
  WHERE id=NEW.studentId AND currentRank=NEW.fromRank AND archived_at IS NULL
    AND EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE id=NEW.toRank AND archived_at IS NULL);
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Invalid promotion') END;
END;
--> statement-breakpoint
CREATE TRIGGER schedule_public_default AFTER INSERT ON "dojang-core_schedule" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_schedule" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
CREATE TRIGGER classSession_public_default AFTER INSERT ON "dojang-core_classSession" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_classSession" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
CREATE TRIGGER rankPromotion_public_default AFTER INSERT ON "dojang-core_rankPromotion" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_rankPromotion" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
CREATE TRIGGER attendance_revision_UPDATE BEFORE UPDATE ON "dojang-core_attendance_revision" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER attendance_revision_DELETE BEFORE DELETE ON "dojang-core_attendance_revision" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER no_group_overlap BEFORE INSERT ON "dojang-core_classSessionGroup"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classSession" s JOIN "dojang-core_classSessionGroup" g ON s.id=g.session_id JOIN "dojang-core_classSession" n ON n.id=NEW.session_id WHERE s.state<>'cancelled' AND s.start_time<n.end_time AND s.end_time>n.start_time AND g.group_id=NEW.group_id)
BEGIN SELECT RAISE(ABORT,'constraint failed: group overlap'); END;
--> statement-breakpoint
CREATE TRIGGER schedule_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_schedule"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER classSession_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_classSession"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER rankPromotion_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_rankPromotion"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER feed_attendance_INSERT AFTER INSERT ON "dojang-core_attendance"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.session_id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
CREATE TRIGGER feed_attendance_UPDATE AFTER UPDATE OF status,revision ON "dojang-core_attendance"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.session_id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
CREATE TRIGGER feed_attendance_DELETE AFTER DELETE ON "dojang-core_attendance"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (OLD.session_id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
CREATE TRIGGER feed_class_roster_INSERT AFTER INSERT ON "dojang-core_class_roster"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.session_id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
CREATE TRIGGER feed_class_roster_DELETE AFTER DELETE ON "dojang-core_class_roster"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (OLD.session_id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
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
--> statement-breakpoint
CREATE TRIGGER credited_cycle BEFORE UPDATE OF date,state ON "dojang-core_examination"
WHEN (NEW.date<>OLD.date OR NEW.state='cancelled') AND EXISTS (
 SELECT 1 FROM "dojang-core_exam_credit" c WHERE c.exam_id=OLD.public_id
 AND NOT EXISTS (SELECT 1 FROM "dojang-core_promotion_correction" pc WHERE pc.promotion_id=c.promotion_id))
BEGIN
 SELECT RAISE(ABORT,'Final examination');
END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_rankPromotion_INSERT BEFORE INSERT ON "dojang-core_rankPromotion" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.fromRank AND target=NEW.toRank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_candidate_INSERT BEFORE INSERT ON "dojang-core_exam_candidate" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_candidate_UPDATE BEFORE UPDATE OF from_rank,to_rank ON "dojang-core_exam_candidate" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER feed_classSession_UPDATE AFTER UPDATE OF state ON "dojang-core_classSession"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
CREATE TRIGGER attendance_staff_mark BEFORE INSERT ON "dojang-core_attendance"
WHEN NEW.method NOT IN ('manual','barcode','student_qr')
BEGIN SELECT RAISE(ABORT,'Invalid attendance method'); END;
--> statement-breakpoint
CREATE TRIGGER attendance_method_fixed BEFORE UPDATE OF method ON "dojang-core_attendance"
WHEN NEW.method IS NOT OLD.method
BEGIN SELECT RAISE(ABORT,'Immutable attendance method'); END;
--> statement-breakpoint
CREATE TRIGGER retire_card AFTER UPDATE OF archived_at ON "dojang-core_persons"
WHEN NEW.archived_at IS NOT OLD.archived_at
BEGIN UPDATE "dojang-core_persons" SET card_token=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
CREATE TRIGGER no_reschedule_overlap BEFORE UPDATE OF start_time,end_time ON "dojang-core_classSession"
WHEN EXISTS (
  SELECT 1 FROM "dojang-core_classSessionGroup" current_group
  JOIN "dojang-core_classSessionGroup" other_group USING(group_id)
  JOIN "dojang-core_classSession" s ON s.id=other_group.session_id
  WHERE current_group.session_id=NEW.id AND s.id<>NEW.id AND s.state<>'cancelled'
    AND s.start_time<NEW.end_time AND s.end_time>NEW.start_time
)
BEGIN SELECT RAISE(ABORT,'constraint failed: reschedule overlap'); END;
