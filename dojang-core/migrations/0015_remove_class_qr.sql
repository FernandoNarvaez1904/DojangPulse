DROP TRIGGER feed_classSession_UPDATE;
--> statement-breakpoint
ALTER TABLE "dojang-core_classSession" DROP COLUMN window_id;
--> statement-breakpoint
CREATE TRIGGER feed_classSession_UPDATE AFTER UPDATE OF state ON "dojang-core_classSession"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
--> statement-breakpoint
DELETE FROM "dojang-core_permission_grant" WHERE permission IN ('deny:attendance.openWindow','deny:attendance.closeWindow','deny:attendance.getClassQr','deny:attendance.selfCheckIn');
--> statement-breakpoint
CREATE TRIGGER attendance_staff_mark BEFORE INSERT ON "dojang-core_attendance"
WHEN NEW.method NOT IN ('manual','barcode','student_qr')
BEGIN SELECT RAISE(ABORT,'Invalid attendance method'); END;
--> statement-breakpoint
CREATE TRIGGER attendance_method_fixed BEFORE UPDATE OF method ON "dojang-core_attendance"
WHEN NEW.method IS NOT OLD.method
BEGIN SELECT RAISE(ABORT,'Immutable attendance method'); END;
