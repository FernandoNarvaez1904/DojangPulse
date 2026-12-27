ALTER TABLE "dojang-core_ranks" ADD code TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX rank_code ON "dojang-core_ranks"(code);
--> statement-breakpoint
UPDATE "dojang-core_ranks" SET code=CASE
WHEN lower(trim(name)) IN ('gup_10','blanco · 10.º gup','10 gup','gup 10','blanco','white','blanco · 10.er gup','blanco · 10 gup') THEN 'GUP_10'
WHEN lower(trim(name)) IN ('gup_9','blanco avanzado · 9.º gup','9 gup','gup 9','blanco avanzado','white advanced','blanco avanzado · 9.er gup','blanco avanzado · 9 gup') THEN 'GUP_9'
WHEN lower(trim(name)) IN ('gup_8','amarillo · 8.º gup','8 gup','gup 8','amarillo','yellow','amarillo · 8.er gup','amarillo · 8 gup') THEN 'GUP_8'
WHEN lower(trim(name)) IN ('gup_7','amarillo avanzado · 7.º gup','7 gup','gup 7','amarillo avanzado','yellow advanced','amarillo avanzado · 7.er gup','amarillo avanzado · 7 gup') THEN 'GUP_7'
WHEN lower(trim(name)) IN ('gup_6','verde · 6.º gup','6 gup','gup 6','verde','green','verde · 6.er gup','verde · 6 gup') THEN 'GUP_6'
WHEN lower(trim(name)) IN ('gup_5','verde avanzado · 5.º gup','5 gup','gup 5','verde avanzado','green advanced','verde avanzado · 5.er gup','verde avanzado · 5 gup') THEN 'GUP_5'
WHEN lower(trim(name)) IN ('gup_4','azul · 4.º gup','4 gup','gup 4','azul','blue','azul · 4.er gup','azul · 4 gup') THEN 'GUP_4'
WHEN lower(trim(name)) IN ('gup_3','azul avanzado · 3.º gup','3 gup','gup 3','azul avanzado','blue advanced','azul avanzado · 3.er gup','azul avanzado · 3 gup') THEN 'GUP_3'
WHEN lower(trim(name)) IN ('gup_2','rojo · 2.º gup','2 gup','gup 2','rojo','red','rojo · 2.er gup','rojo · 2 gup') THEN 'GUP_2'
WHEN lower(trim(name)) IN ('gup_1','rojo avanzado · 1.º gup','1 gup','gup 1','rojo avanzado','red advanced','rojo avanzado · 1.er gup','rojo avanzado · 1 gup') THEN 'GUP_1'
WHEN lower(trim(name)) IN ('poom_1','rojo y negro · 1.º poom','1 poom','poom 1') THEN 'POOM_1'
WHEN lower(trim(name)) IN ('poom_2','rojo y negro · 2.º poom','2 poom','poom 2') THEN 'POOM_2'
WHEN lower(trim(name)) IN ('poom_3','rojo y negro · 3.º poom','3 poom','poom 3') THEN 'POOM_3'
WHEN lower(trim(name)) IN ('poom_4','rojo y negro · 4.º poom','4 poom','poom 4') THEN 'POOM_4'
WHEN lower(trim(name)) IN ('dan_1','negro · 1.º dan','1 dan','dan 1','black','negro') THEN 'DAN_1'
WHEN lower(trim(name)) IN ('dan_2','negro · 2.º dan','2 dan','dan 2') THEN 'DAN_2'
WHEN lower(trim(name)) IN ('dan_3','negro · 3.º dan','3 dan','dan 3') THEN 'DAN_3'
WHEN lower(trim(name)) IN ('dan_4','negro · 4.º dan','4 dan','dan 4') THEN 'DAN_4'
WHEN lower(trim(name)) IN ('dan_5','negro · 5.º dan','5 dan','dan 5') THEN 'DAN_5'
WHEN lower(trim(name)) IN ('dan_6','negro · 6.º dan','6 dan','dan 6') THEN 'DAN_6'
WHEN lower(trim(name)) IN ('dan_7','negro · 7.º dan','7 dan','dan 7') THEN 'DAN_7'
WHEN lower(trim(name)) IN ('dan_8','negro · 8.º dan','8 dan','dan 8') THEN 'DAN_8'
WHEN lower(trim(name)) IN ('dan_9','negro · 9.º dan','9 dan','dan 9') THEN 'DAN_9'
END;
--> statement-breakpoint
INSERT INTO "dojang-core_write_guard" SELECT NOT EXISTS(SELECT 1 FROM "dojang-core_ranks" WHERE code IS NULL);
--> statement-breakpoint
DELETE FROM "dojang-core_write_guard";
--> statement-breakpoint
WITH catalog(code,name) AS (VALUES ('GUP_10','Blanco · 10.º Gup'),
('GUP_9','Blanco Avanzado · 9.º Gup'),
('GUP_8','Amarillo · 8.º Gup'),
('GUP_7','Amarillo Avanzado · 7.º Gup'),
('GUP_6','Verde · 6.º Gup'),
('GUP_5','Verde Avanzado · 5.º Gup'),
('GUP_4','Azul · 4.º Gup'),
('GUP_3','Azul Avanzado · 3.º Gup'),
('GUP_2','Rojo · 2.º Gup'),
('GUP_1','Rojo Avanzado · 1.º Gup'),
('POOM_1','Rojo y negro · 1.º Poom'),
('POOM_2','Rojo y negro · 2.º Poom'),
('POOM_3','Rojo y negro · 3.º Poom'),
('POOM_4','Rojo y negro · 4.º Poom'),
('DAN_1','Negro · 1.º Dan'),
('DAN_2','Negro · 2.º Dan'),
('DAN_3','Negro · 3.º Dan'),
('DAN_4','Negro · 4.º Dan'),
('DAN_5','Negro · 5.º Dan'),
('DAN_6','Negro · 6.º Dan'),
('DAN_7','Negro · 7.º Dan'),
('DAN_8','Negro · 8.º Dan'),
('DAN_9','Negro · 9.º Dan'))
UPDATE "dojang-core_ranks" SET prevRankId=NULL,nextRankId=NULL, archived_at=NULL,name=(SELECT name FROM catalog WHERE catalog.code="dojang-core_ranks".code);
--> statement-breakpoint
WITH catalog(code,name) AS (VALUES ('GUP_10','Blanco · 10.º Gup'),
('GUP_9','Blanco Avanzado · 9.º Gup'),
('GUP_8','Amarillo · 8.º Gup'),
('GUP_7','Amarillo Avanzado · 7.º Gup'),
('GUP_6','Verde · 6.º Gup'),
('GUP_5','Verde Avanzado · 5.º Gup'),
('GUP_4','Azul · 4.º Gup'),
('GUP_3','Azul Avanzado · 3.º Gup'),
('GUP_2','Rojo · 2.º Gup'),
('GUP_1','Rojo Avanzado · 1.º Gup'),
('POOM_1','Rojo y negro · 1.º Poom'),
('POOM_2','Rojo y negro · 2.º Poom'),
('POOM_3','Rojo y negro · 3.º Poom'),
('POOM_4','Rojo y negro · 4.º Poom'),
('DAN_1','Negro · 1.º Dan'),
('DAN_2','Negro · 2.º Dan'),
('DAN_3','Negro · 3.º Dan'),
('DAN_4','Negro · 4.º Dan'),
('DAN_5','Negro · 5.º Dan'),
('DAN_6','Negro · 6.º Dan'),
('DAN_7','Negro · 7.º Dan'),
('DAN_8','Negro · 8.º Dan'),
('DAN_9','Negro · 9.º Dan'))
INSERT INTO "dojang-core_ranks"(code,name) SELECT code,name FROM catalog c WHERE NOT EXISTS(SELECT 1 FROM "dojang-core_ranks" r WHERE r.code=c.code);
--> statement-breakpoint
CREATE VIEW "dojang-core_rank_path" AS WITH paths(source,target,preferred) AS (VALUES ('GUP_10','GUP_9',1),
('GUP_9','GUP_8',1),
('GUP_8','GUP_7',1),
('GUP_7','GUP_6',1),
('GUP_6','GUP_5',1),
('GUP_5','GUP_4',1),
('GUP_4','GUP_3',1),
('GUP_3','GUP_2',1),
('GUP_2','GUP_1',1),
('GUP_1','DAN_1',1),
('GUP_1','POOM_1',0),
('POOM_1','POOM_2',1),
('POOM_1','DAN_1',0),
('POOM_2','POOM_3',1),
('POOM_2','DAN_2',0),
('POOM_3','POOM_4',1),
('POOM_3','DAN_3',0),
('POOM_4','DAN_4',1),
('DAN_1','DAN_2',1),
('DAN_2','DAN_3',1),
('DAN_3','DAN_4',1),
('DAN_4','DAN_5',1),
('DAN_5','DAN_6',1),
('DAN_6','DAN_7',1),
('DAN_7','DAN_8',1),
('DAN_8','DAN_9',1)) SELECT a.id AS source,b.id AS target,preferred FROM paths JOIN "dojang-core_ranks" a ON a.code=paths.source JOIN "dojang-core_ranks" b ON b.code=paths.target;
--> statement-breakpoint
UPDATE "dojang-core_ranks" SET nextRankId=(SELECT target FROM "dojang-core_rank_path" WHERE source="dojang-core_ranks".id AND preferred=1),prevRankId=(SELECT source FROM "dojang-core_rank_path" WHERE target="dojang-core_ranks".id ORDER BY preferred DESC LIMIT 1);
--> statement-breakpoint
CREATE TRIGGER fixed_rank_INSERT BEFORE INSERT ON "dojang-core_ranks" BEGIN SELECT RAISE(ABORT,'Immutable Taekwondo rank'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_rank_UPDATE BEFORE UPDATE ON "dojang-core_ranks" BEGIN SELECT RAISE(ABORT,'Immutable Taekwondo rank'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_rank_DELETE BEFORE DELETE ON "dojang-core_ranks" BEGIN SELECT RAISE(ABORT,'Immutable Taekwondo rank'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_rankPromotion_INSERT BEFORE INSERT ON "dojang-core_rankPromotion" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.fromRank AND target=NEW.toRank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_candidate_INSERT BEFORE INSERT ON "dojang-core_exam_candidate" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_candidate_UPDATE BEFORE UPDATE OF from_rank,to_rank ON "dojang-core_exam_candidate" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_rule_INSERT BEFORE INSERT ON "dojang-core_exam_rule" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
--> statement-breakpoint
CREATE TRIGGER fixed_path_exam_rule_UPDATE BEFORE UPDATE OF from_rank,to_rank ON "dojang-core_exam_rule" WHEN NOT EXISTS(SELECT 1 FROM "dojang-core_rank_path" WHERE source=NEW.from_rank AND target=NEW.to_rank) BEGIN SELECT RAISE(ABORT,'Invalid rank transition'); END;
