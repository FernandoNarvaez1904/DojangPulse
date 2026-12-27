-- Stop before changing records if an existing student still needs a plan.
INSERT INTO "dojang-core_write_guard" SELECT NOT EXISTS (
 SELECT 1 FROM "dojang-core_persons" p WHERE isCoach=0 AND NOT EXISTS (
 SELECT 1 FROM "dojang-core_membership" m WHERE m.person_id=p.id AND m.public_id IS NOT NULL));
--> statement-breakpoint
DELETE FROM "dojang-core_write_guard";
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" ADD card_token TEXT;
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" ADD initial_membership TEXT REFERENCES "dojang-core_membership"(public_id) DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
CREATE UNIQUE INDEX card_token_unique ON "dojang-core_persons"(card_token);
--> statement-breakpoint
UPDATE "dojang-core_persons" SET card_token=lower(hex(randomblob(16))), initial_membership=(
 SELECT public_id FROM "dojang-core_membership" WHERE person_id="dojang-core_persons".id ORDER BY starts_on,id LIMIT 1);
--> statement-breakpoint
-- A student and the corresponding plan must commit together, including bulk imports.
CREATE TRIGGER student_initial_plan AFTER INSERT ON "dojang-core_persons"
BEGIN
 UPDATE "dojang-core_persons" SET card_token=lower(hex(randomblob(16))),
 initial_membership=CASE WHEN NEW.isCoach=0 THEN lower(hex(randomblob(16))) END WHERE id=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER student_keep_plan BEFORE UPDATE OF initial_membership,isCoach ON "dojang-core_persons"
WHEN (NEW.isCoach=0 AND NEW.initial_membership IS NULL)
 OR (OLD.initial_membership IS NOT NULL AND NEW.initial_membership IS NOT OLD.initial_membership)
 OR EXISTS(SELECT 1 FROM "dojang-core_membership" WHERE public_id=NEW.initial_membership AND person_id<>NEW.id)
BEGIN SELECT RAISE(ABORT,'Student membership required'); END;
--> statement-breakpoint
CREATE TRIGGER membership_owner_insert BEFORE INSERT ON "dojang-core_membership"
WHEN EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE initial_membership=NEW.public_id AND id<>NEW.person_id)
BEGIN SELECT RAISE(ABORT,'Invalid membership owner'); END;
--> statement-breakpoint
CREATE TRIGGER membership_owner_fixed BEFORE UPDATE OF person_id,public_id ON "dojang-core_membership"
WHEN EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE initial_membership=NEW.public_id AND id<>NEW.person_id)
BEGIN SELECT RAISE(ABORT,'Invalid membership owner'); END;
--> statement-breakpoint
CREATE TRIGGER retire_card AFTER UPDATE OF archived_at,isCoach ON "dojang-core_persons"
WHEN NEW.archived_at IS NOT OLD.archived_at OR NEW.isCoach<>OLD.isCoach
BEGIN UPDATE "dojang-core_persons" SET card_token=lower(hex(randomblob(16))) WHERE id=NEW.id; END;
