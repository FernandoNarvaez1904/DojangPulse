-- Snapshot now includes the tables, columns and indexes already created by 0003.
CREATE TABLE `dojang-core_attendance_feed` (
	`session_id` integer PRIMARY KEY NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `dojang-core_classSession`(`id`) ON UPDATE no action ON DELETE cascade
);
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
CREATE TRIGGER feed_classSession_UPDATE AFTER UPDATE OF state,window_id ON "dojang-core_classSession"
BEGIN
 INSERT INTO "dojang-core_attendance_feed"(session_id,revision) VALUES (NEW.id,1)
 ON CONFLICT(session_id) DO UPDATE SET revision=revision+1;
END;
