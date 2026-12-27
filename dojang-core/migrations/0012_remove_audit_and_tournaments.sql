DROP TRIGGER "audit_persons_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_persons_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_persons_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_attendance_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_attendance_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_attendance_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_rankPromotion_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_rankPromotion_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_rankPromotion_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_payment_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_membership_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_membership_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_membership_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_fee_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_fee_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_fee_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_medical_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_medical_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_medical_DELETE";
--> statement-breakpoint
DROP TRIGGER "audit_personGroup_INSERT";
--> statement-breakpoint
DROP TRIGGER "audit_personGroup_UPDATE";
--> statement-breakpoint
DROP TRIGGER "audit_personGroup_DELETE";
--> statement-breakpoint
DROP TRIGGER "ranks_version_INSERT";
--> statement-breakpoint
DROP TRIGGER "ranks_version_UPDATE";
--> statement-breakpoint
DROP TRIGGER "rankRequirement_version_INSERT";
--> statement-breakpoint
DROP TRIGGER "rankRequirement_version_UPDATE";
--> statement-breakpoint
DROP TRIGGER "membership_version_INSERT";
--> statement-breakpoint
DROP TRIGGER "membership_version_UPDATE";
--> statement-breakpoint
DROP TRIGGER "schedule_version_INSERT";
--> statement-breakpoint
DROP TRIGGER "schedule_version_UPDATE";
--> statement-breakpoint
DROP TABLE "dojang-core_competitionResult";
--> statement-breakpoint
DROP TABLE "dojang-core_tournament";
--> statement-breakpoint
DROP TABLE "dojang-core_audit_event";
--> statement-breakpoint
DROP TABLE "dojang-core_audit_context";
--> statement-breakpoint
DROP TABLE "dojang-core_entity_version";
--> statement-breakpoint
DELETE FROM "dojang-core_permission_grant"
WHERE permission GLOB 'deny:tournaments.*'
   OR permission GLOB 'deny:competitions.*'
   OR permission = 'deny:me.getCompetitions';
