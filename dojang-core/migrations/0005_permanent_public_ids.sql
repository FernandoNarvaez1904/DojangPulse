CREATE TRIGGER groups_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_groups"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER ranks_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_ranks"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER rankRequirement_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_rankRequirement"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER persons_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_persons"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER contacts_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_contacts"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER schedule_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_schedule"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER classSession_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_classSession"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER tournament_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_tournament"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER competitionResult_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_competitionResult"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER membership_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_membership"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER fee_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_fee"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER payment_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_payment"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
CREATE TRIGGER rankPromotion_permanent_id BEFORE UPDATE OF public_id ON "dojang-core_rankPromotion"
WHEN OLD.public_id IS NOT NULL AND OLD.public_id IS NOT NEW.public_id
BEGIN SELECT RAISE(ABORT,'Immutable public identifier'); END;
--> statement-breakpoint
