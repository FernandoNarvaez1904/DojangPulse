# Dojang Core API v1

Use `POST /rpc/v1/{domain}/{operation}` with the current Better Auth session,
a same-origin request and `Content-Type: application/json`. The API serves one
school. Actor identity comes from the session. The server validates both
the input and the response against Zod schemas.

Administrators with MFA can open `GET /rpc/v1/docs` and download
`GET /rpc/v1/openapi.json`. The interactive console sends real requests to
the current installation. Use disposable Miniflare D1 for experiments. The OpenAPI 3.1
document covers the school procedures and attendance stream. Better Auth,
invitation acceptance and private files have their own HTTP contracts.

## Client migration

The old `/rpc` prefix is an alias for v1. Both paths use the new contracts.
Move callers to the versioned URL. Future incompatible changes require a new
major path. Browser clients may import the `SchoolClient` type with
`import type`. Keep runtime server imports out of browser bundles.

- Send public strings for all entity references, including arrays of groups
  and contacts. The server accepts ULIDs and the 32-character lowercase
  hex IDs assigned to older records. Numeric database keys are private.
- Rank references are enum strings from `GUP_10` through `GUP_1`,
  `POOM_1` through `POOM_4` and `DAN_1` through `DAN_9`. Use `ranks.list`
  for labels and `ranks.get` for one code. The default next rank after
  Gup 1 is Dan 1. Poom 1 is also available. Poom ranks can progress to
  the next Poom or the equivalent Dan. Conversions require explicit approval
  through the normal promotion process. Cycle requirements apply per path.
- Use the permanent `JDK-XXXXXXXX` code for `studentId` and `coachId`.
  Instructor inputs previously called `coach` now use `coachId`.
  Student archive and restore take `studentId`. Account IDs come from Better Auth.
- Read camelCase properties. Single-record operations return one object.
  Simple commands return `{"ok":true}`. Fee generation returns the new fee
  or `null` when no charge is created. Consult the operation schema for
  revision, count, payment and check-in results.
- Collections return `{items, nextCursor}`. Paginated queries accept `limit`
  from 1 to 100, default 25. Replace numeric `after` with the previous
  `nextCursor` as `cursor`. Keep the same account, operation and filters.
  A null cursor ends the list. Complete rosters always use a null cursor.
  A rejected cursor requires restarting the query from the first page.
- Monetary values are integers in the school's minor units. Instants use Unix
  milliseconds. Dates and monthly periods use `YYYY-MM-DD` and `YYYY-MM`.
  Use a new idempotency key for each distinct payment, reversal or fee
  adjustment and reuse it for retries of that request.
- Use oRPC error codes. Invalid input returns 400, missing authentication
  401, denied access 403, unavailable records 404 and conflicts 409.

For example, send this body to `POST /rpc/v1/groups/list`.

```json
{"json":{"limit":25}}
```

A response with a single group looks like this.

```json
{"json":{"items":[{"id":"01JDKG5X1KTSY4CAQ2YEAX61SD","name":"Junior"}],"nextCursor":null}}
```

## Access

`me.getPermissions` returns roles, explicit grants and effective operation
names. Access to a particular student or class still requires the applicable
relationship. Administrators with MFA can use `accounts.revokePermission`
and `accounts.grantPermission` with `userId`, `permission` and `reason`.
Use an operation name such as `me.getClasses` to restrict or restore a role's
default access. An exception cannot expand the target role or restrict an
administrator. Only administrators can read and edit full medical records.
Coaches need `promotions.approve` for promotion decisions. Removing the
corresponding role clears those grants.

## Attendance and files

Administrators and assigned coaches can subscribe with EventSource to
`GET /rpc/v1/attendance/stream?classId={publicId}`. Listen for `roster`
events. Replace the displayed roster with the event's `items` and use
`state` and `revision` for the class. Each connection starts
with a full snapshot. The Worker checks the session, permission, assignment
and D1 revision every three seconds. It sends snapshots on change and ends
the connection after about 20 seconds. EventSource reconnects automatically.
Close the stream when leaving a class. Use `attendance.getRoster` for a
one-time read. Only administrators and assigned coaches mark attendance.
For `attendance.scanStudentId` send the card URL in `cardUrl` for method
`student_qr`, or the school ID in `studentId` for a barcode or legacy QR.
Supply the class ID and an idempotency key. Opening a public link never marks attendance.

`me.getPortalContext` returns the school name, timezone, locale, currency,
precision and attendance correction hours plus the signed-in instructor's
school code if applicable. Class lists include display names. The directory
includes rank and group names subject to permissions. `me.getStudents` includes
the linked rank, self and guardian relationships, and adult eligibility without
returning the date of birth.

`GET /files/card/{studentId}` returns a private, two-page PDF for printing.
Administrators can search by name or ID with `students.list`. Students and
guardians can retrieve linked profiles with `me.getStudents`. The file
route requires an administrator session with MFA for every print format.

The Trazo front shows the student's name, birth date (DD/MM/YYYY), current
rank, permanent ID and a circular portrait or initials. Upload a centered
upright JPEG with the entire face inside the central square. The portal, cards and new certificates
use the fixed rank names and belt markings. Historical certificates keep
their original snapshots.

The back uses the school phone or, when unlisted, the portal hostname. The
issue date is the day the PDF was generated in the school's time zone.
The barcode encodes the JDK ID. The QR opens `GET /id/{token}` without login.
The digital card returned by `identification.getStudentCard` includes the URL,
QR, barcode and rank. Public viewers see only the first given name, surname
initial, last four ID characters, school and belt. Archiving retires the link.
Administrators can also call `identification.rotateCard` with `studentId` and
the current `url`. Reprint after rotation, a rank change or a portrait change.

| Query | Output |
|---|---|
| Omitted or `?format=card` | Two 85.60 × 53.98 mm pages for an ID card printer |
| `?format=bleed` | A 3 mm bleed on every side, with a card-size PDF TrimBox |
| `?format=letter` or `?format=a4` | Centered card on each side with matching crop marks |

On paper, print both pages on the same sheet in portrait orientation, at actual size
(100%) with long-edge duplex flipping. Trim to the marks. Use the PDF for printing.

GET /files/photo/{studentId}
returns a private photo. Administrators can PUT JPEG bytes or DELETE at the
same path. GET /files/receipt/{studentId}/{receiptId} returns a PDF or HTTP 202
while rendering is pending. POST /invite/accept consumes a verified invitation.

Each `students.create` request and each row in `students.importBulk` requires
a `membership` object with `plan`, positive `fee` in minor units, ISO date
`start` and optional `end`. Currency comes from school settings. Student and
membership commit in the same batch. Pausing or ending a plan preserves the link.

See [Examinations and milestones](examinations.md) for cycle timing, scoring, billing, private PDFs and badge rules.

## Management workflows

The v1 baseline covers 161 school operations in 26 domains plus the roster
stream. Run `pnpm api:check` to compare the OpenAPI paths, schemas, role
rules and permission dependencies with the reviewed fingerprints in
`tests/contracts-v1.json`. After reviewing an intentional compatible change,
run `pnpm api:snapshot` and review the affected paths. Changes to SQL behavior
also require integration tests. Each registered procedure must have a successful
call in the disposable D1 lifecycle suite.

| Workflow | Contract |
|---|---|
| Coach classes | `me.getClasses` uses the coach's session to find primary and assistant assignments. `classes.getAssignments` returns groups and instructors with the primary flag. |
| Student record | `students.getProfile` combines the record, rank name, groups, linked contacts and memberships for administrators. Family accounts keep using the linked student queries. |
| Family access | `guardians.listForStudent` returns contacts including emergency contacts. `guardians.update` changes the relationship and flags. Removing guardian status revokes access and pending invitations. Setting it requires a separate private invitation for login access. |
| Invitations | Admins can call `accounts.listInvitations` by state or email search. `accounts.resendInvitation` replaces an eligible pending or expired invitation and invalidates the previous token. |
| Bulk work | `students.importBulk` takes up to 50 student objects and an idempotency key, returning JDK codes in input order. `enrollment.createBulk` takes one group and up to 50 distinct student IDs. Each batch is atomic. |
| Monthly billing | `fees.generateBulk` accepts one period and up to 50 distinct membership IDs. It reports generated and skipped counts, including charges that already exist. |
| Receivables | `fees.get`, `fees.getOutstanding` and `billing.getStatement` return an overdue flag. A positive balance becomes overdue on the first school-local date after the due date plus grace days. Listing queries accept `overdueOnly`. |
| Transactions | Administrators can filter `billing.getTransactions` by student, kind and posting date. Payments are positive, reversals negative, and fee adjustments carry their original signed change to the charge. |
| Attendance | `reports.attendance` uses completed classes and optionally filters by group, student and class date. Percentage is 100 times present divided by present plus absent. Excused marks are counted separately. The percentage is null when every mark is excused. |
| School overview | `reports.dashboard` counts unarchived students and upcoming scheduled classes. It reports current outstanding and overdue balances and net payments posted in the requested school-local month, grouped by currency. |

Combined views respect the permissions of their component queries. Use
`me.getPermissions` for the current list of available operations. Record-level
checks still apply.

For directory lists, use `archived: true` to retrieve archived entries.
The default selects active entries. Directory queries support `search`,
`sortBy` (created or name), `sort` (asc or desc) and cursor pagination.
Date filters use inclusive `startDate` and `endDate` in the school timezone.
Schedules and memberships match periods overlapping the range. The OpenAPI
schema lists supported filters for each operation.

Send the latest `revision` from the read response when updating a student,
group, contact or requirement, rescheduling a class,
changing membership terms or correcting attendance. Reload the current
record after a conflict before retrying an edit. Service errors include
`data.requestId` for log correlation and `data.reason` for client handling.
Conflict reasons include `STATE_CONFLICT`, `DUPLICATE_RECORD`,
`CLASS_CONFLICT`, `OVERPAYMENT`, `PROMOTION_CONFLICT`,
`INACTIVE_INSTRUCTOR`, `PROTECTED_RECORD` and `LAST_ADMIN`. Session and
input validation errors may have only the standard oRPC code.

| Domain | Queries | Actions |
|---|---|---|
| [accounts](../dojang-core/src/server/services/accounts) | get, list, listInvitations | grantPermission, invite, resendInvitation, restore, revokeInvitation, revokePermission, revokeRole, revokeSessions, suspend |
| [attendance](../dojang-core/src/server/services/attendance) | getRevisions, getRoster, getSummary | correct, finalize, record, recordBulk, scanStudentId |
| [billing](../dojang-core/src/server/services/billing) | getStatement, getStudentBalance, getSummary, getTransactions | — |
| [classes](../dojang-core/src/server/services/classes) | get, getAssignments, list | assignGroup, assignInstructor, cancel, create, removeGroup, removeInstructor, reschedule, start |
| [contacts](../dojang-core/src/server/services/contacts) | get, list | archive, create, restore, update |
| [enrollment](../dojang-core/src/server/services/enrollment) | getHistory | create, createBulk, remove, transfer |
| [examinations](../dojang-core/src/server/services/examinations) | get, getGrades, getRoster, list, listRules, listSeries | assignExaminer, cancel, close, create, createSeries, endSeries, grade, recordResult, register, removeExaminer, reschedule, setRule, withdraw |
| [fees](../dojang-core/src/server/services/fees) | get, getOutstanding | adjust, generate, generateBulk |
| [groups](../dojang-core/src/server/services/groups) | get, getRoster, list | archive, create, restore, update |
| [guardians](../dojang-core/src/server/services/guardians) | getStudents, listForStudent | link, revokeAccess, unlink, update |
| [identification](../dojang-core/src/server/services/identification) | getStudentCard | rotateCard |
| [instructors](../dojang-core/src/server/services/instructors) | getSchedule, list | activate, create, deactivate |
| [me](../dojang-core/src/server/services/me) | getAttendance, getClasses, getExaminations, getPermissions, getProfile, getProgress, getPromotions, getSchedule, getStudents | — |
| [medical](../dojang-core/src/server/services/medical) | get, getEmergencySummary | update |
| [memberships](../dojang-core/src/server/services/memberships) | get, getHistory, list | create, end, pause, resume, updateTerms |
| [milestones](../dojang-core/src/server/services/milestones) | getProgress, list, listBadges | archive, award, create, evaluate, revoke |
| [payments](../dojang-core/src/server/services/payments) | get, list | record, reverse |
| [progress](../dojang-core/src/server/services/progress) | getEligibility, getHistory | recordEvaluation |
| [promotions](../dojang-core/src/server/services/promotions) | list | complete, correct |
| [ranks](../dojang-core/src/server/services/ranks) | get, list | — |
| [receipts](../dojang-core/src/server/services/receipts) | get, list | — |
| [reports](../dojang-core/src/server/services/reports) | attendance, dashboard | — |
| [requirements](../dojang-core/src/server/services/requirements) | get, list | archive, create, restore, update |
| [schedules](../dojang-core/src/server/services/schedules) | get, list | archive, create, generate, restore |
| [settings](../dojang-core/src/server/services/settings) | get | initialize, update |
| [students](../dojang-core/src/server/services/students) | get, getProfile, list | archive, create, importBulk, restore, update |
