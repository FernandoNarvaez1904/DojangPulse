-- Detach students without rebuilding persons or changing existing card tokens and IDs.
DROP TRIGGER student_initial_plan;
--> statement-breakpoint
DROP TRIGGER student_keep_plan;
--> statement-breakpoint
DROP TRIGGER membership_owner_insert;
--> statement-breakpoint
DROP TRIGGER membership_owner_fixed;
--> statement-breakpoint
ALTER TABLE "dojang-core_persons" DROP COLUMN initial_membership;
--> statement-breakpoint
CREATE TRIGGER student_card_token AFTER INSERT ON "dojang-core_persons"
BEGIN
 UPDATE "dojang-core_persons" SET card_token=lower(hex(randomblob(16))) WHERE id=NEW.id;
END;
--> statement-breakpoint
ALTER TABLE "dojang-core_exam_candidate" DROP COLUMN fee_id;
--> statement-breakpoint
ALTER TABLE "dojang-core_exam_series" DROP COLUMN fee_minor;
--> statement-breakpoint
ALTER TABLE "dojang-core_examination" DROP COLUMN fee_minor;
--> statement-breakpoint
UPDATE "dojang-core_school_settings" SET config=json_remove(config,'$.currency','$.precision','$.billingDay','$.graceDays','$.firstMonth','$.receiptPrefix');
--> statement-breakpoint
DELETE FROM "dojang-core_outbox_event" WHERE kind IN ('membership','receipt.generate');
--> statement-breakpoint
DELETE FROM "dojang-core_permission_grant" WHERE replace(substr(permission,1,instr(permission,'.')-1),'deny:','') IN ('memberships','fees','payments','receipts','billing');
--> statement-breakpoint
DELETE FROM "dojang-core_idempotency_key" WHERE operation='payment' OR substr(operation,1,instr(operation,'.')-1) IN ('memberships','fees','payments','receipts','billing');
--> statement-breakpoint
DROP TRIGGER payment_balance;
--> statement-breakpoint
DROP TRIGGER fee_adjustment_balance;
--> statement-breakpoint
DROP TRIGGER payment_reversal_balance;
--> statement-breakpoint
DROP VIEW "dojang-core_balance";
--> statement-breakpoint
DROP TABLE "dojang-core_receipt";
--> statement-breakpoint
DROP TABLE "dojang-core_payment_reversal";
--> statement-breakpoint
DROP TABLE "dojang-core_payment";
--> statement-breakpoint
DROP TABLE "dojang-core_fee_adjustment";
--> statement-breakpoint
DROP TABLE "dojang-core_fee";
--> statement-breakpoint
DROP TABLE "dojang-core_membership_terms";
--> statement-breakpoint
DROP TABLE "dojang-core_membership";
