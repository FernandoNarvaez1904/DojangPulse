import {
  type Context,
  fail,
  rows,
  stmt,
  guard,
  write,
  z,
} from "../services/core";

export const allowedRoles = {
  "milestones.create": [],
  "milestones.archive": [],
  "milestones.list": ["student", "guardian"],
  "milestones.getProgress": ["student", "guardian"],
  "milestones.evaluate": [],
  "milestones.award": [],
  "milestones.revoke": [],
  "milestones.listBadges": ["student", "guardian"],
  "examinations.create": [],
  "examinations.createSeries": [],
  "examinations.endSeries": [],
  "examinations.listSeries": [],
  "examinations.list": [],
  "examinations.get": [],
  "examinations.reschedule": [],
  "examinations.cancel": [],
  "examinations.close": [],
  "examinations.setRule": [],
  "examinations.listRules": [],
  "examinations.register": [],
  "examinations.withdraw": [],
  "examinations.getRoster": [],
  "examinations.grade": [],
  "examinations.getGrades": [],
  "me.getExaminations": ["student", "guardian"],
  "examinations.recordResult": [],
  "enrollment.createBulk": [],
  "students.importBulk": [],
  "reports.dashboard": [],
  "reports.attendance": [],
  "accounts.resendInvitation": [],
  "accounts.listInvitations": [],
  "guardians.update": [],
  "students.getProfile": [],
  "guardians.listForStudent": [],
  "accounts.get": [],
  "accounts.grantPermission": [],
  "accounts.invite": [],
  "accounts.list": [],
  "accounts.restore": [],
  "accounts.revokeInvitation": [],
  "accounts.revokePermission": [],
  "accounts.revokeRole": [],
  "accounts.revokeSessions": [],
  "accounts.suspend": [],
  "attendance.requestAbsence": ["student", "guardian"],
  "attendance.listAbsences": [],
  "attendance.reviewAbsence": [],
  "attendance.correct": [],
  "attendance.finalize": [],
  "attendance.getRevisions": [],
  "attendance.getRoster": [],
  "attendance.getSummary": [],
  "attendance.record": [],
  "attendance.recordBulk": [],
  "attendance.scanStudentId": [],
  "classes.assignGroup": [],
  "classes.cancel": [],
  "classes.create": [],
  "classes.get": [],
  "classes.list": [],
  "classes.removeGroup": [],
  "classes.reschedule": [],
  "classes.start": [],
  "contacts.archive": [],
  "contacts.create": [],
  "contacts.get": [],
  "contacts.list": [],
  "contacts.restore": [],
  "contacts.update": [],
  "enrollment.create": [],
  "enrollment.getHistory": [],
  "enrollment.remove": [],
  "enrollment.transfer": [],
  "groups.archive": [],
  "groups.create": [],
  "groups.get": [],
  "groups.getRoster": [],
  "groups.list": [],
  "groups.restore": [],
  "groups.update": [],
  "guardians.getStudents": [],
  "guardians.link": [],
  "guardians.revokeAccess": [],
  "guardians.unlink": [],
  "identification.rotateCard": [],
  "identification.getStudentCard": ["student", "guardian"],
  "me.getHistory": ["student", "guardian"],
  "me.getAttendance": ["student", "guardian"],
  "me.getPermissions": ["guardian", "student", "user"],
  "me.getPortalContext": ["guardian", "student"],
  "me.getProfile": ["guardian", "student", "user"],
  "me.getProgress": ["student", "guardian"],
  "me.getPromotions": ["student", "guardian"],
  "me.getSchedule": ["student", "guardian"],
  "me.getMedical": ["student", "guardian"],
  "me.getCardVisibility": ["student", "guardian"],
  "me.updateCardVisibility": ["student", "guardian"],
  "me.updateMedical": ["student", "guardian"],
  "me.getStudents": ["guardian", "student", "user"],
  "medical.get": [],
  "medical.getEmergencySummary": [],
  "medical.update": [],
  "progress.getEligibility": ["student", "guardian"],
  "progress.getHistory": [],
  "progress.recordEvaluation": [],
  "promotions.complete": [],
  "promotions.correct": [],
  "promotions.list": [],
  "ranks.get": [],
  "ranks.list": [],
  "requirements.archive": [],
  "requirements.create": [],
  "requirements.get": [],
  "requirements.list": [],
  "requirements.restore": [],
  "requirements.update": [],
  "schedules.archive": [],
  "schedules.create": [],
  "schedules.generate": [],
  "schedules.get": [],
  "schedules.list": [],
  "schedules.restore": [],
  "schedules.update": [],
  "settings.get": [],
  "settings.initialize": [],
  "settings.update": [],
  "students.archive": [],
  "students.create": [],
  "students.get": ["student", "guardian"],
  "students.list": [],
  "students.restore": [],
  "students.update": [],
} as const;
export type Operation = keyof typeof allowedRoles;
export const operations = Object.keys(allowedRoles) as Operation[];
export const prerequisites: Partial<Record<Operation, Operation[]>> = {
  "examinations.recordResult": [
    "promotions.complete",
    "examinations.getRoster",
  ],
  "examinations.getGrades": ["examinations.getRoster"],
  "examinations.grade": ["examinations.getRoster"],
  "me.getHistory": [
    "me.getAttendance",
    "me.getExaminations",
    "milestones.listBadges",
    "me.getSchedule",
  ],
  "me.getExaminations": ["me.getPromotions"],
  "students.importBulk": ["students.create"],
  "enrollment.createBulk": ["enrollment.create"],
  "students.getProfile": [
    "students.get",
    "guardians.listForStudent",
    "groups.list",
    "ranks.get",
  ],
  "guardians.listForStudent": ["contacts.get", "guardians.getStudents"],
  "reports.attendance": ["students.list", "attendance.getSummary"],
  "reports.dashboard": ["students.list", "classes.list"],
};
const editable = operations.filter((op) => allowedRoles[op].length);
export const permission = z.enum(editable);
export function permitted(
  roles: string[],
  op: Operation,
  access: ReadonlySet<string>,
): boolean {
  if (roles.includes("admin")) return true;
  return (
    allowedRoles[op].some((r) => roles.includes(r)) &&
    !access.has("deny:" + op) &&
    (prerequisites[op] ?? []).every((key) => permitted(roles, key, access))
  );
}
export async function permissionsFor(c: Context) {
  return new Set(
    (
      await rows(
        c,
        "SELECT permission FROM @permission_grant WHERE user_id=?",
        c.userId,
      )
    ).map((row) => String(row.permission)),
  );
}
export async function authorize(c: Context, op: Operation) {
  const admin = c.roles.includes("admin");
  if (!admin && !allowedRoles[op].some((role) => c.roles.includes(role)))
    fail("FORBIDDEN");
  if (!permitted(c.roles, op, admin ? new Set() : await permissionsFor(c)))
    fail("FORBIDDEN");
}
export async function changePermission(
  c: Context,
  i: {
    permission: z.output<typeof permission>;
    userId: string;
    reason: string;
  },
  grant: boolean,
) {
  const op = i.permission as Operation;
  const key = "deny:" + op;
  return write(
    c,
    grant ? "accounts.grantPermission" : "accounts.revokePermission",
    i.userId,
    [
      guard(
        c,
        "EXISTS(SELECT 1 FROM @user u,json_each(?) r WHERE u.id=? AND instr(','||u.role||',',','||r.value||',')>0 AND instr(','||u.role||',',',admin,')=0)",
        JSON.stringify(allowedRoles[op]),
        i.userId,
      ),
      stmt(
        c,
        !grant
          ? "INSERT INTO @permission_grant(user_id,permission) VALUES(?,?)"
          : "DELETE FROM @permission_grant WHERE user_id=? AND permission=?",
        i.userId,
        key,
      ),
      guard(c),
    ],
    i.permission + " " + i.reason,
  );
}
