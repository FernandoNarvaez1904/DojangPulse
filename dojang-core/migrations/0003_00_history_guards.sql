DROP TRIGGER paid_fee;
--> statement-breakpoint
CREATE TRIGGER paid_fee BEFORE UPDATE OF id,membership_id,period,due_on,amount_minor ON "dojang-core_fee"
WHEN EXISTS(SELECT 1 FROM "dojang-core_payment" WHERE fee_id=OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'Paid fee locked');
END;
--> statement-breakpoint
DROP TRIGGER payment_UPDATE;
--> statement-breakpoint
CREATE TRIGGER payment_UPDATE BEFORE UPDATE OF id,fee_id,amount_minor,method,reference,recorded_at ON "dojang-core_payment"
BEGIN
  SELECT RAISE(ABORT, 'Immutable payment');
END;
--> statement-breakpoint
DROP TRIGGER promotion_UPDATE;
--> statement-breakpoint
CREATE TRIGGER promotion_UPDATE BEFORE UPDATE OF id,recorded_at,fromRank,toRank,success,observations,coachId,studentId ON "dojang-core_rankPromotion"
WHEN OLD.success IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'Final examination');
END;
--> statement-breakpoint
DROP TRIGGER promotion_apply_UPDATE;
--> statement-breakpoint
CREATE TRIGGER promotion_apply_UPDATE AFTER UPDATE OF success ON "dojang-core_rankPromotion"
WHEN NEW.success=1
BEGIN
  UPDATE "dojang-core_persons" SET currentRank=NEW.toRank
  WHERE id=NEW.studentId AND currentRank=NEW.fromRank AND archived_at IS NULL
    AND EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE id=NEW.toRank AND archived_at IS NULL)
    AND EXISTS(SELECT 1 FROM "dojang-core_persons" WHERE id=NEW.coachId AND isCoach=1 AND archived_at IS NULL);
  SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Invalid promotion') END;
END;
