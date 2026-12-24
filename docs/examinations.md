# Examinations and milestones

The API uses [the v1 request envelope](api.md). All examples below use fictional dates and student codes. Dates follow the configured school time zone. No rank order, cycle interval, badge, grading scale or price is seeded.

## A four-month calendar

An administrator can call `POST /rpc/v1/examinations/createSeries` with this body.

```json
{
  "json": {
    "name": "Examen de grado",
    "firstDate": "2027-04-30",
    "intervalMonths": 4,
    "feeMinor": 2500,
    "rubric": {
      "passingScore": 70,
      "criteria": [
        {"name": "Técnica", "weight": 60},
        {"name": "Poomsae", "weight": 40}
      ]
    }
  }
}
```

This produces April 30, August 30 and December 30. Each date comes from the original anchor. A January 31 monthly series uses February's last day and returns to March 31. Intervals range from 1 to 36 calendar months. The inclusive `endDate` is optional. The scheduler maintains a 36-month horizon and retries preserve each occurrence's identity, cancellations and individual date changes. Start dates must be today or later. The single school has one cycle calendar at a time.

Use `examinations.listSeries` for series IDs, `list` with a series ID or date range for occurrences, and `get` for details and panel members. To change cadence, end the existing series with `endSeries` before creating the next. Cancel or withdraw populated future occurrences first. Use the latest revision and a reason when moving or cancelling a date. A move stays within the series and cannot pass a neighboring cycle. Finalized results, submitted grades and dates credited to successful promotions are protected.

For a one-off assessment, call `examinations.create` with `name` and `date`. The same optional rubric and fee fields apply. A one-off may have one or many candidates. It never adds cycle credit.

## Belt rules

1. Create the belts and save the complete order through `ranks.reorder`.
2. Call `examinations.setRule` with the public IDs of each adjacent pair as `from` and `to`. Set `minimumCycles` to 1 for white to yellow and 2 for blue to red, for example. These are independent rules. Use `listRules` to read the revision for edits. Zero removes the wait.
3. Keep any time, training or skill requirements on the destination belt. The cycle rule is an additional condition.
4. Query `progress.getEligibility` with `studentId` and `to` to see required, reached and remaining cycles plus the next scheduled cycle date and the other requirements.

Every distinct recurring exam date after joining or earning the current belt counts once, including today. Missed and failed sittings still count. Cancelled occurrences and future dates do not. A March joiner can qualify for a one-cycle transition on April 30. A student promoted on April 30 who then needs two cycles must wait for August and December. A valid correction restores prior rank history. The legacy `promotions.complete` operation also enforces cycle rules and cannot replace a registered exam result on the exam date.

## Exam day

- Administrators assign or remove instructors with `assignExaminer` and `removeExaminer`. Office staff or administrators register each student with `register`, supplying `examId`, `studentId` and the destination rank ID in `to`. Registration can precede eligibility. The server checks eligibility again before a pass.
- Free exams omit `membershipId`. For a priced exam include the student's active membership covering that date. Registration creates an invoice in school minor units due on the originally booked date. Its source starts with `exam:`. Tuition retains the source `monthly`. Use the existing payment, reversal, receipt and statement operations. A date move preserves issued invoices. Only an administrator can withdraw a candidate or cancel an exam. Reverse payments first. The system offsets unpaid balances with adjustments and preserves posted money. Payment is tracked independently of exam results.
- Office staff and assigned examiners use `getRoster`. Each assigned examiner submits `grade` once per student with their own `coachId` and an array of integer scores from 0 to 100 in criterion order. An admin can enter grades for an assigned examiner. The 1–12 distinct weights must total 100. Review submitted marks using `getGrades`. Every panel member must grade before finalization with a rubric. The final score is the mean of weighted totals rounded to two decimal places. Without a rubric the decision is manual.
- Call `recordResult` with `examId`, `studentId`, `coachId`, `passed` and optional `observations`. An assigned coach needs the promotions.approve grant. Administrators can record for an assigned examiner. Passing requires the rubric minimum and belt eligibility as of the exam date. Results are immutable. Use `promotions.correct` with a reason to invalidate a result. A correction also invalidates the certificate. Close an exam using `close` after recording all results or withdrawing absentees.
- `me.getExaminations` returns linked registrations and results to students and approved guardians. The queue sends registration, date change, withdrawal, cancellation, result and correction notices to verified linked accounts. Email omits grades and observations.
- Private PDF routes use the same session. Staff and assigned examiners can retrieve `GET /files/exam-sheet/{studentId}/{examId}`. Office staff and linked families can retrieve `GET /files/certificate/{studentId}/{examId}` after a valid pass.

## Badges for complete periods

An administrator can call `POST /rpc/v1/milestones/create` to define a badge.

```json
{
  "json": {
    "name": "Asistencia perfecta",
    "metric": "attendancePercent",
    "target": 100,
    "window": "cycles",
    "length": 1,
    "startsOn": "2027-01-01",
    "repeatable": true
  }
}
```

Windows are consecutive, non-overlapping periods. Days and months use `startsOn` as the anchor. For example, use `window` of `months` and `length` of 3 for quarterly awards. Cycles start the day after the previous non-cancelled recurring exam and include exam day. For the first exam, the prior boundary is inferred from the cadence, preserving month-end when the first date ends a month. A new series starts a fresh grouping. The first complete period must start on or after `startsOn`. Students who join after its first local day must wait for the next full period. A student joining in March can earn April belt credit but cannot earn the January–April badge.

| Metric | Measurement within the period |
|---|---|
| attendancePercent | Whole percentage of completed rostered classes attended, excluding excused absences. No classes gives zero. |
| classes | Number of completed classes marked present. |
| minutes | Whole minutes of completed classes marked present. |
| level, repetitions | Best recorded evaluation for the supplied matching `requirementId`. |
| passedExams | Successful, uncorrected promotions. Scheduled exams use their exam date. |
| manual | Target 1. An assigned coach or administrator awards it with a reason after the period closes. |

Use `milestones.list` for definitions, `getProgress` for a student's period and remaining amount, and `listBadges` for earned awards. These reads enforce family links or coach assignment. An optional `date` selects a period in `getProgress`. The scheduler evaluates closed periods daily, catching up in batches of 12. Administrators can run `evaluate` for a specific `milestoneId` and inclusive `periodEnd` after late data entry. Manual awards use `award` with the same fields plus `studentId` and `reason`.

One-time badges have one permanent issuance per student and rule. Repeatable badges allow one issuance per complete period. Replaying a job cannot duplicate either. Corrections to attendance or exams do not silently remove past awards. Use `revoke` with a reason to invalidate an award. Revocation preserves the original record and prevents automatic reissue for that scope. Archive old definitions and create new ones to change rules. Badges do not change belt eligibility.
