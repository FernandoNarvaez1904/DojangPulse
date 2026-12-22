# Backend operations

POST /rpc/{domain}/{operation} with an oRPC JSON envelope such as `{"json":{"limit":25}}`.
The linked operation folders contain the exact Zod input contracts. Authenticate with
the same-origin Better Auth session. Roles alone do not grant access to linked
student data. Administrator MFA is mandatory. Failure responses use the oRPC
error code. Use a new idempotency key for each distinct payment, reversal or
fee adjustment and reuse the same key for retries.

GET /files/card/{studentId} returns a printable PDF. GET /files/photo/{studentId}
returns a private photo. Authorized staff can PUT JPEG bytes or DELETE at the
same path. GET /files/receipt/{studentId}/{receiptId} returns a PDF or HTTP 202
while rendering is pending. POST /invite/accept consumes a verified invitation.

The class QR endpoint issues a signed token and a URL containing that token
in the fragment. Refresh at expiresAt. Students authenticate before confirming
their own check-in. Coach scanners send the plain ID printed on the card.

| Domain | Queries | Actions |
|---|---|---|
| [accounts](../dojang-core/src/server/services/accounts) | get, list | grantPermission, invite, restore, revokeInvitation, revokePermission, revokeRole, revokeSessions, suspend |
| [attendance](../dojang-core/src/server/services/attendance) | getClassQr, getRevisions, getRoster, getSummary | closeWindow, correct, finalize, openWindow, record, recordBulk, scanStudentId, selfCheckIn |
| [audit](../dojang-core/src/server/services/audit) | getOperation, getUserActivity, getVersions, list | — |
| [billing](../dojang-core/src/server/services/billing) | getStatement, getStudentBalance, getSummary | — |
| [classes](../dojang-core/src/server/services/classes) | get, list | assignGroup, assignInstructor, cancel, create, removeGroup, removeInstructor, reschedule, start |
| [competitions](../dojang-core/src/server/services/competitions) | getResults | recordResult |
| [contacts](../dojang-core/src/server/services/contacts) | get, list | archive, create, restore, update |
| [enrollment](../dojang-core/src/server/services/enrollment) | getHistory | create, remove, transfer |
| [fees](../dojang-core/src/server/services/fees) | get, getOutstanding | adjust, generate |
| [groups](../dojang-core/src/server/services/groups) | get, getRoster, list | archive, create, restore, update |
| [guardians](../dojang-core/src/server/services/guardians) | getStudents | link, revokeAccess, unlink |
| [identification](../dojang-core/src/server/services/identification) | getStudentCard | — |
| [instructors](../dojang-core/src/server/services/instructors) | getSchedule, list | activate, create, deactivate |
| [me](../dojang-core/src/server/services/me) | getAttendance, getCompetitions, getPermissions, getProfile, getProgress, getPromotions, getSchedule, getStudents | — |
| [medical](../dojang-core/src/server/services/medical) | get, getAccessHistory, getEmergencySummary | update |
| [memberships](../dojang-core/src/server/services/memberships) | get, getHistory, list | create, end, pause, resume, updateTerms |
| [payments](../dojang-core/src/server/services/payments) | get, list | record, reverse |
| [progress](../dojang-core/src/server/services/progress) | getEligibility, getHistory | recordEvaluation |
| [promotions](../dojang-core/src/server/services/promotions) | list | complete, correct |
| [ranks](../dojang-core/src/server/services/ranks) | get, list | archive, create, reorder, restore, update |
| [receipts](../dojang-core/src/server/services/receipts) | get, list | — |
| [requirements](../dojang-core/src/server/services/requirements) | get, list | archive, create, restore, update |
| [schedules](../dojang-core/src/server/services/schedules) | get, list | archive, create, generate, restore |
| [settings](../dojang-core/src/server/services/settings) | get | initialize, update |
| [students](../dojang-core/src/server/services/students) | get, list | archive, create, restore, update |
| [tournaments](../dojang-core/src/server/services/tournaments) | get, list | archive, create, restore, update |
