ALTER TABLE `dojang-core_medical` ADD `emergency_name` text;--> statement-breakpoint
ALTER TABLE `dojang-core_medical` ADD `emergency_relationship` text;--> statement-breakpoint
ALTER TABLE `dojang-core_medical` ADD `emergency_phone` text;
--> statement-breakpoint
CREATE TRIGGER student_medical_default AFTER INSERT ON "dojang-core_persons"
BEGIN
  INSERT INTO "dojang-core_medical"(person_id) VALUES(NEW.id);
END;
--> statement-breakpoint
INSERT INTO "dojang-core_medical"(person_id)
SELECT p.id FROM "dojang-core_persons" p
WHERE NOT EXISTS (SELECT 1 FROM "dojang-core_medical" m WHERE m.person_id=p.id);
