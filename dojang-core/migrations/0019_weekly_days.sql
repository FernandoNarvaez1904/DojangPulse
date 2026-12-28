ALTER TABLE "dojang-core_schedule" ADD "weekday_mask" integer
  CHECK (weekday_mask IS NULL OR (typeof(weekday_mask)='integer' AND weekday_mask BETWEEN 1 AND 127
    AND (weekday_mask & ((1 << weekday) - 1)) = (1 << (weekday - 1))));
