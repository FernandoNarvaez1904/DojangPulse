ALTER TABLE "dojang-core_groups" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_groups" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX groups_public ON "dojang-core_groups"(public_id);
--> statement-breakpoint
CREATE TRIGGER groups_public_default AFTER INSERT ON "dojang-core_groups" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_groups" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_ranks" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_ranks" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX ranks_public ON "dojang-core_ranks"(public_id);
--> statement-breakpoint
CREATE TRIGGER ranks_public_default AFTER INSERT ON "dojang-core_ranks" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_ranks" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_rankRequirement" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_rankRequirement" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX rankRequirement_public ON "dojang-core_rankRequirement"(public_id);
--> statement-breakpoint
CREATE TRIGGER rankRequirement_public_default AFTER INSERT ON "dojang-core_rankRequirement" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_rankRequirement" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_persons" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX persons_public ON "dojang-core_persons"(public_id);
--> statement-breakpoint
CREATE TRIGGER persons_public_default AFTER INSERT ON "dojang-core_persons" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_persons" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_contacts" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_contacts" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX contacts_public ON "dojang-core_contacts"(public_id);
--> statement-breakpoint
CREATE TRIGGER contacts_public_default AFTER INSERT ON "dojang-core_contacts" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_contacts" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_schedule" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_schedule" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX schedule_public ON "dojang-core_schedule"(public_id);
--> statement-breakpoint
CREATE TRIGGER schedule_public_default AFTER INSERT ON "dojang-core_schedule" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_schedule" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_classSession" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_classSession" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX classSession_public ON "dojang-core_classSession"(public_id);
--> statement-breakpoint
CREATE TRIGGER classSession_public_default AFTER INSERT ON "dojang-core_classSession" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_classSession" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_tournament" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_tournament" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX tournament_public ON "dojang-core_tournament"(public_id);
--> statement-breakpoint
CREATE TRIGGER tournament_public_default AFTER INSERT ON "dojang-core_tournament" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_tournament" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_competitionResult" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_competitionResult" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX competitionResult_public ON "dojang-core_competitionResult"(public_id);
--> statement-breakpoint
CREATE TRIGGER competitionResult_public_default AFTER INSERT ON "dojang-core_competitionResult" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_competitionResult" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_membership" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_membership" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX membership_public ON "dojang-core_membership"(public_id);
--> statement-breakpoint
CREATE TRIGGER membership_public_default AFTER INSERT ON "dojang-core_membership" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_membership" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_fee" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_fee" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX fee_public ON "dojang-core_fee"(public_id);
--> statement-breakpoint
CREATE TRIGGER fee_public_default AFTER INSERT ON "dojang-core_fee" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_fee" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_payment" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_payment" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX payment_public ON "dojang-core_payment"(public_id);
--> statement-breakpoint
CREATE TRIGGER payment_public_default AFTER INSERT ON "dojang-core_payment" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_payment" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_rankPromotion" ADD public_id TEXT;
--> statement-breakpoint
UPDATE "dojang-core_rankPromotion" SET public_id=lower(hex(randomblob(16)));
--> statement-breakpoint
CREATE UNIQUE INDEX rankPromotion_public ON "dojang-core_rankPromotion"(public_id);
--> statement-breakpoint
CREATE TRIGGER rankPromotion_public_default AFTER INSERT ON "dojang-core_rankPromotion" WHEN NEW.public_id IS NULL BEGIN UPDATE "dojang-core_rankPromotion" SET public_id=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
--> statement-breakpoint
ALTER TABLE "dojang-core_classSession" ADD state TEXT NOT NULL DEFAULT 'scheduled' CHECK(state IN ('scheduled','active','completed','cancelled'));
--> statement-breakpoint
ALTER TABLE "dojang-core_classSession" ADD window_id TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_classSession" ADD reason TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_attendance" ADD method TEXT NOT NULL DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "dojang-core_attendance" ADD recorded_by TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_attendance" ADD revision INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "dojang-core_audit_event" ADD operation_id TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_audit_event" ADD request_id TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_audit_event" ADD subject TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_audit_event" ADD reason TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_membership" ADD paused INTEGER DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" ADD revision INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
CREATE TABLE "dojang-core_school_settings" (id INTEGER PRIMARY KEY CHECK(id=1), config TEXT NOT NULL CHECK(json_valid(config)));
--> statement-breakpoint
CREATE TABLE "dojang-core_guardian_access" (user_id TEXT REFERENCES "dojang-core_user"(id), person_id INTEGER REFERENCES "dojang-core_persons"(id), contact_id INTEGER REFERENCES "dojang-core_contacts"(id), PRIMARY KEY(user_id,person_id));
--> statement-breakpoint
CREATE TABLE "dojang-core_class_roster" (session_id INTEGER REFERENCES "dojang-core_classSession"(id),person_id INTEGER REFERENCES "dojang-core_persons"(id),PRIMARY KEY(session_id,person_id));
--> statement-breakpoint
CREATE TABLE "dojang-core_attendance_revision" (id INTEGER PRIMARY KEY, attendance_id INTEGER REFERENCES "dojang-core_attendance"(id), previous TEXT, current TEXT, actor TEXT, reason TEXT, recorded_at INTEGER);
--> statement-breakpoint
CREATE TABLE "dojang-core_progress_history" (id INTEGER PRIMARY KEY,person_id INTEGER REFERENCES "dojang-core_persons"(id),requirement_id INTEGER REFERENCES "dojang-core_rankRequirement"(id),level INTEGER, actor TEXT, recorded_at INTEGER);
--> statement-breakpoint
CREATE TABLE "dojang-core_payment_reversal" (id INTEGER PRIMARY KEY,payment_id INTEGER NOT NULL REFERENCES "dojang-core_payment"(id), amount INTEGER NOT NULL CHECK(amount>0),reason TEXT NOT NULL,actor TEXT NOT NULL, recorded_at INTEGER);
--> statement-breakpoint
CREATE TABLE "dojang-core_fee_adjustment" (id INTEGER PRIMARY KEY,fee_id INTEGER NOT NULL REFERENCES "dojang-core_fee"(id),amount INTEGER NOT NULL CHECK(amount<>0),reason TEXT NOT NULL,actor TEXT NOT NULL,recorded_at INTEGER);
--> statement-breakpoint
CREATE TABLE "dojang-core_receipt" (id INTEGER PRIMARY KEY AUTOINCREMENT,public_id TEXT UNIQUE NOT NULL,payment_id INTEGER UNIQUE NOT NULL REFERENCES "dojang-core_payment"(id),snapshot TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE "dojang-core_idempotency_key" (actor TEXT,operation TEXT,key TEXT, digest TEXT NOT NULL,result TEXT, PRIMARY KEY(actor,operation,key));
--> statement-breakpoint
CREATE TABLE "dojang-core_write_guard" (ok INTEGER NOT NULL CONSTRAINT business_conflict CHECK(ok=1));
--> statement-breakpoint
CREATE TABLE "dojang-core_invitation" (id TEXT PRIMARY KEY,email TEXT NOT NULL,role TEXT NOT NULL,person_id INTEGER REFERENCES "dojang-core_persons"(id),contact_id INTEGER REFERENCES "dojang-core_contacts"(id),token_hash TEXT UNIQUE NOT NULL,expires INTEGER NOT NULL,state TEXT NOT NULL DEFAULT 'pending');
--> statement-breakpoint
CREATE TABLE "dojang-core_outbox_event" (id TEXT PRIMARY KEY,kind TEXT NOT NULL,payload TEXT NOT NULL,created_at INTEGER NOT NULL,completed_at INTEGER,lease_until INTEGER,attempts INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE TABLE "dojang-core_entity_version" (id TEXT PRIMARY KEY,kind TEXT NOT NULL,subject TEXT NOT NULL,snapshot TEXT NOT NULL,actor TEXT, recorded_at INTEGER);
--> statement-breakpoint
CREATE UNIQUE INDEX one_self_profile ON "dojang-core_persons"(user_id) WHERE user_id IS NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX schedule_occurrence ON "dojang-core_classSession"(schedule_id,start_time) WHERE schedule_id IS NOT NULL;
--> statement-breakpoint
CREATE INDEX attendance_lookup ON "dojang-core_attendance"(person_id,session_id);
--> statement-breakpoint
CREATE INDEX classSession_lookup ON "dojang-core_classSession"(coach_id,start_time);
--> statement-breakpoint
CREATE INDEX audit_event_lookup ON "dojang-core_audit_event"(subject,id);
--> statement-breakpoint
CREATE INDEX membership_lookup ON "dojang-core_membership"(person_id);
--> statement-breakpoint
CREATE INDEX payment_lookup ON "dojang-core_payment"(fee_id);
--> statement-breakpoint
CREATE INDEX personGroup_lookup ON "dojang-core_personGroup"(personId,removed_at);
--> statement-breakpoint
CREATE INDEX payment_reversal_lookup ON "dojang-core_payment_reversal"(payment_id);
--> statement-breakpoint
CREATE INDEX fee_adjustment_lookup ON "dojang-core_fee_adjustment"(fee_id);
--> statement-breakpoint
CREATE INDEX outbox_event_lookup ON "dojang-core_outbox_event"(completed_at,lease_until);
--> statement-breakpoint
INSERT INTO "dojang-core_class_roster" SELECT session_id,person_id FROM "dojang-core_attendance";
--> statement-breakpoint
CREATE VIEW "dojang-core_balance" AS SELECT f.*,
 f.amount_minor + coalesce((SELECT sum(amount) FROM "dojang-core_fee_adjustment" WHERE fee_id=f.id),0)
 - coalesce((SELECT sum(amount_minor) FROM "dojang-core_payment" WHERE fee_id=f.id),0)
 + coalesce((SELECT sum(r.amount) FROM "dojang-core_payment_reversal" r JOIN "dojang-core_payment" p ON r.payment_id=p.id WHERE p.fee_id=f.id),0)
 AS outstanding FROM "dojang-core_fee" f;
--> statement-breakpoint
DROP TRIGGER payment_balance;
--> statement-breakpoint
CREATE TRIGGER payment_balance BEFORE INSERT ON "dojang-core_payment" WHEN NEW.amount_minor>(SELECT outstanding FROM "dojang-core_balance" WHERE id=NEW.fee_id) BEGIN SELECT RAISE(ABORT,'Overpayment'); END;
--> statement-breakpoint
CREATE TRIGGER fee_adjustment_balance BEFORE INSERT ON "dojang-core_fee_adjustment" WHEN NEW.amount+(SELECT outstanding FROM "dojang-core_balance" WHERE id=NEW.fee_id)<0 BEGIN SELECT RAISE(ABORT,'Overpayment'); END;
--> statement-breakpoint
CREATE TRIGGER payment_reversal_balance BEFORE INSERT ON "dojang-core_payment_reversal" WHEN NEW.amount+coalesce((SELECT sum(amount) FROM "dojang-core_payment_reversal" WHERE payment_id=NEW.payment_id),0)>(SELECT amount_minor FROM "dojang-core_payment" WHERE id=NEW.payment_id) BEGIN SELECT RAISE(ABORT,'Overpayment'); END;
--> statement-breakpoint
CREATE TRIGGER payment_reversal_UPDATE BEFORE UPDATE ON "dojang-core_payment_reversal" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER payment_reversal_DELETE BEFORE DELETE ON "dojang-core_payment_reversal" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER fee_adjustment_UPDATE BEFORE UPDATE ON "dojang-core_fee_adjustment" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER fee_adjustment_DELETE BEFORE DELETE ON "dojang-core_fee_adjustment" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER receipt_UPDATE BEFORE UPDATE ON "dojang-core_receipt" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER receipt_DELETE BEFORE DELETE ON "dojang-core_receipt" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER entity_version_UPDATE BEFORE UPDATE ON "dojang-core_entity_version" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER entity_version_DELETE BEFORE DELETE ON "dojang-core_entity_version" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER attendance_revision_UPDATE BEFORE UPDATE ON "dojang-core_attendance_revision" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER attendance_revision_DELETE BEFORE DELETE ON "dojang-core_attendance_revision" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER progress_history_UPDATE BEFORE UPDATE ON "dojang-core_progress_history" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER progress_history_DELETE BEFORE DELETE ON "dojang-core_progress_history" BEGIN SELECT RAISE(ABORT,'Immutable history'); END;
--> statement-breakpoint
CREATE TRIGGER no_coach_overlap BEFORE INSERT ON "dojang-core_classSession"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classSession" s WHERE s.state<>'cancelled' AND s.start_time<NEW.end_time AND s.end_time>NEW.start_time AND (s.coach_id=NEW.coach_id OR EXISTS(SELECT 1 FROM "dojang-core_classInstructor" a WHERE a.session_id=s.id AND a.coach_id=NEW.coach_id)))
BEGIN SELECT RAISE(ABORT,'constraint failed: coach overlap'); END;
--> statement-breakpoint
CREATE TRIGGER no_group_overlap BEFORE INSERT ON "dojang-core_classSessionGroup"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classSession" s JOIN "dojang-core_classSessionGroup" g ON s.id=g.session_id JOIN "dojang-core_classSession" n ON n.id=NEW.session_id WHERE s.state<>'cancelled' AND s.start_time<n.end_time AND s.end_time>n.start_time AND g.group_id=NEW.group_id)
BEGIN SELECT RAISE(ABORT,'constraint failed: group overlap'); END;
--> statement-breakpoint
CREATE TABLE "dojang-core_permission_grant"(user_id TEXT REFERENCES "dojang-core_user"(id),permission TEXT,PRIMARY KEY(user_id,permission));
--> statement-breakpoint
CREATE TRIGGER no_assistant_overlap BEFORE INSERT ON "dojang-core_classInstructor"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classSession" s JOIN "dojang-core_classSession" n ON n.id=NEW.session_id WHERE s.state<>'cancelled' AND s.start_time<n.end_time AND s.end_time>n.start_time AND (s.coach_id=NEW.coach_id OR EXISTS(SELECT 1 FROM "dojang-core_classInstructor" a WHERE a.session_id=s.id AND a.coach_id=NEW.coach_id)))
BEGIN SELECT RAISE(ABORT,'constraint failed: assistant overlap'); END;
--> statement-breakpoint
CREATE TRIGGER ranks_version_INSERT AFTER INSERT ON "dojang-core_ranks"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'ranks','ranks-'||NEW.id,json_object('name',NEW.name,'prevRankId',NEW.prevRankId,'nextRankId',NEW.nextRankId,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER ranks_version_UPDATE AFTER UPDATE OF name,prevRankId,nextRankId,archived_at ON "dojang-core_ranks"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'ranks','ranks-'||NEW.id,json_object('name',NEW.name,'prevRankId',NEW.prevRankId,'nextRankId',NEW.nextRankId,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER rankRequirement_version_INSERT AFTER INSERT ON "dojang-core_rankRequirement"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'rankRequirement','rankRequirement-'||NEW.id,json_object('name',NEW.name,'rankId',NEW.rankId,'levelNeeded',NEW.levelNeeded,'unit',NEW.unit,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER rankRequirement_version_UPDATE AFTER UPDATE OF name,rankId,levelNeeded,unit,archived_at ON "dojang-core_rankRequirement"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'rankRequirement','rankRequirement-'||NEW.id,json_object('name',NEW.name,'rankId',NEW.rankId,'levelNeeded',NEW.levelNeeded,'unit',NEW.unit,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER membership_version_INSERT AFTER INSERT ON "dojang-core_membership"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'membership','membership-'||NEW.id,json_object('plan',NEW.plan,'monthly_fee_minor',NEW.monthly_fee_minor,'currency',NEW.currency,'starts_on',NEW.starts_on,'ends_on',NEW.ends_on,'paused',NEW.paused),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER membership_version_UPDATE AFTER UPDATE OF plan,monthly_fee_minor,currency,starts_on,ends_on,paused ON "dojang-core_membership"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'membership','membership-'||NEW.id,json_object('plan',NEW.plan,'monthly_fee_minor',NEW.monthly_fee_minor,'currency',NEW.currency,'starts_on',NEW.starts_on,'ends_on',NEW.ends_on,'paused',NEW.paused),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER schedule_version_INSERT AFTER INSERT ON "dojang-core_schedule"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'schedule','schedule-'||NEW.id,json_object('weekday',NEW.weekday,'start_minute',NEW.start_minute,'duration_minutes',NEW.duration_minutes,'timezone',NEW.timezone,'starts_on',NEW.starts_on,'ends_on',NEW.ends_on,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TRIGGER schedule_version_UPDATE AFTER UPDATE OF weekday,start_minute,duration_minutes,timezone,starts_on,ends_on,archived_at ON "dojang-core_schedule"
  BEGIN INSERT INTO "dojang-core_entity_version"(id,kind,subject,snapshot,recorded_at) VALUES(lower(hex(randomblob(16))),'schedule','schedule-'||NEW.id,json_object('weekday',NEW.weekday,'start_minute',NEW.start_minute,'duration_minutes',NEW.duration_minutes,'timezone',NEW.timezone,'starts_on',NEW.starts_on,'ends_on',NEW.ends_on,'archived_at',NEW.archived_at),unixepoch()*1000); END;
--> statement-breakpoint
CREATE TABLE "dojang-core_audit_context"(id INTEGER PRIMARY KEY CHECK(id=1),actor TEXT,request_id TEXT,operation_id TEXT);
--> statement-breakpoint
CREATE TRIGGER attribute_record AFTER INSERT ON "dojang-core_audit_event" WHEN NEW.operation_id IS NULL AND EXISTS(SELECT 1 FROM "dojang-core_audit_context")
BEGIN UPDATE "dojang-core_audit_event" SET (actor_id,request_id,operation_id)=(SELECT actor,request_id,operation_id FROM "dojang-core_audit_context") WHERE id=NEW.id; END;
--> statement-breakpoint
CREATE TRIGGER retain_admin BEFORE UPDATE OF banned,role ON "dojang-core_user"
WHEN instr(','||OLD.role||',',',admin,')>0 AND coalesce(OLD.banned,0)=0 AND
(NEW.banned=1 OR instr(','||coalesce(NEW.role,'')||',',',admin,')=0)
AND NOT EXISTS(SELECT 1 FROM "dojang-core_user" WHERE id<>OLD.id AND instr(','||role||',',',admin,')>0 AND coalesce(banned,0)=0)
BEGIN SELECT RAISE(ABORT,'constraint failed: last admin'); END;
--> statement-breakpoint
CREATE TABLE "dojang-core_membership_terms"(id INTEGER PRIMARY KEY,membership_id INTEGER NOT NULL REFERENCES "dojang-core_membership"(id),period TEXT NOT NULL,monthly_fee_minor INTEGER NOT NULL CHECK(monthly_fee_minor>=0),actor TEXT NOT NULL,UNIQUE(membership_id,period));
--> statement-breakpoint
CREATE TABLE "dojang-core_promotion_correction"(id INTEGER PRIMARY KEY,promotion_id INTEGER NOT NULL UNIQUE REFERENCES "dojang-core_rankPromotion"(id),actor TEXT NOT NULL,reason TEXT NOT NULL,recorded_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE "dojang-core_rate_limit"(bucket TEXT PRIMARY KEY,total INTEGER NOT NULL,expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE "dojang-core_schedule_exception"(session_id INTEGER PRIMARY KEY REFERENCES "dojang-core_classSession"(id),original_start INTEGER NOT NULL,reason TEXT NOT NULL);
--> statement-breakpoint
CREATE TRIGGER no_reschedule_overlap BEFORE UPDATE OF start_time,end_time ON "dojang-core_classSession"
WHEN EXISTS(SELECT 1 FROM "dojang-core_classSession" s WHERE s.id<>NEW.id AND s.state<>'cancelled' AND s.start_time<NEW.end_time AND s.end_time>NEW.start_time AND (
s.coach_id=NEW.coach_id OR s.coach_id IN (SELECT coach_id FROM "dojang-core_classInstructor" WHERE session_id=NEW.id)
OR EXISTS(SELECT 1 FROM "dojang-core_classInstructor" a WHERE a.session_id=s.id AND (a.coach_id=NEW.coach_id OR a.coach_id IN (SELECT coach_id FROM "dojang-core_classInstructor" WHERE session_id=NEW.id)))
OR EXISTS(SELECT 1 FROM "dojang-core_classSessionGroup" sg JOIN "dojang-core_classSessionGroup" ng USING(group_id) WHERE sg.session_id=s.id AND ng.session_id=NEW.id)))
BEGIN SELECT RAISE(ABORT,'constraint failed: reschedule overlap'); END;
--> statement-breakpoint
