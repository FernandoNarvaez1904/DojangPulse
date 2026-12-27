UPDATE "dojang-core_invitation" SET state='revoked'
WHERE role='staff' AND state IN ('pending','expired');
--> statement-breakpoint
DELETE FROM "dojang-core_session" WHERE user_id IN (
 SELECT id FROM "dojang-core_user" WHERE instr(','||role||',',',staff,')>0
);
--> statement-breakpoint
DELETE FROM "dojang-core_permission_grant" WHERE permission IN ('medical.read','medical.update');
--> statement-breakpoint
UPDATE "dojang-core_user"
SET role=coalesce(nullif(trim(replace(','||role||',',',staff,',','),','),''),'user')
WHERE instr(','||role||',',',staff,')>0;
