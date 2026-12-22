CREATE TRIGGER classSession_coach_insert BEFORE INSERT  ON "dojang-core_classSession"
WHEN NOT EXISTS (SELECT 1 FROM "dojang-core_persons" WHERE id = NEW.coach_id AND isCoach = 1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER classSession_coach_update BEFORE UPDATE OF coach_id ON "dojang-core_classSession"
WHEN NOT EXISTS (SELECT 1 FROM "dojang-core_persons" WHERE id = NEW.coach_id AND isCoach = 1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER rankPromotion_coach_insert BEFORE INSERT  ON "dojang-core_rankPromotion"
WHEN NOT EXISTS (SELECT 1 FROM "dojang-core_persons" WHERE id = NEW.coachId AND isCoach = 1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
--> statement-breakpoint
CREATE TRIGGER rankPromotion_coach_update BEFORE UPDATE OF coachId ON "dojang-core_rankPromotion"
WHEN NOT EXISTS (SELECT 1 FROM "dojang-core_persons" WHERE id = NEW.coachId AND isCoach = 1 AND archived_at IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'Active instructor required');
END;
