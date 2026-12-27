import {
  type Context,
  fail,
  rows,
  stmt,
  guard,
  write,
  z,
} from "../services/core";
import { grants } from "../permissions";

export const allowedRoles = {
  "milestones.create": [],
  "milestones.archive": [],
  "milestones.list": ["coach", "student", "guardian"],
  "milestones.getProgress": ["coach", "student", "guardian"],
  "milestones.evaluate": [],
  "milestones.award": ["coach"],
  "milestones.revoke": [],
  "milestones.listBadges": ["coach", "student", "guardian"],
  "examinations.create": [],
  "examinations.createSeries": [],
  "examinations.endSeries": [],
  "examinations.listSeries": ["coach"],
  "examinations.list": ["coach"],
  "examinations.get": ["coach"],
  "examinations.reschedule": [],
  "examinations.cancel": [],
  "examinations.close": [],
  "examinations.setRule": [],
  "examinations.listRules": ["coach"],
  "examinations.assignExaminer": [],
  "examinations.removeExaminer": [],
  "examinations.register": [],
  "examinations.withdraw": [],
  "examinations.getRoster": ["coach"],
  "examinations.grade": ["coach"],
  "examinations.getGrades": ["coach"],
  "me.getExaminations": ["student", "guardian"],
  "examinations.recordResult": ["coach"],
  "fees.generateBulk": [],
  "enrollment.createBulk": [],
  "students.importBulk": [],
  "reports.dashboard": [],
  "reports.attendance": [],
  "billing.getTransactions": [],
  "accounts.resendInvitation": [],
  "accounts.listInvitations": [],
  "guardians.update": [],
  "students.getProfile": [],
  "guardians.listForStudent": [],
  "classes.getAssignments": ["coach"],
  "me.getClasses": ["coach"],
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
  "attendance.correct": ["coach"],
  "attendance.finalize": ["coach"],
  "attendance.getRevisions": ["coach"],
  "attendance.getRoster": ["coach"],
  "attendance.getSummary": ["coach"],
  "attendance.record": ["coach"],
  "attendance.recordBulk": ["coach"],
  "attendance.scanStudentId": ["coach"],
  "billing.getStatement": ["student", "guardian"],
  "billing.getStudentBalance": ["student", "guardian"],
  "billing.getSummary": [],
  "classes.assignGroup": [],
  "classes.assignInstructor": [],
  "classes.cancel": ["coach"],
  "classes.create": [],
  "classes.get": ["coach"],
  "classes.list": [],
  "classes.removeGroup": [],
  "classes.removeInstructor": [],
  "classes.reschedule": [],
  "classes.start": ["coach"],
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
  "fees.adjust": [],
  "fees.generate": [],
  "fees.get": [],
  "fees.getOutstanding": [],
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
  "instructors.activate": [],
  "instructors.create": [],
  "instructors.deactivate": [],
  "instructors.getSchedule": ["coach"],
  "instructors.list": [],
  "me.getAttendance": ["student", "guardian"],
  "me.getPermissions": ["coach", "guardian", "student", "user"],
  "me.getPortalContext": ["coach", "guardian", "student"],
  "me.getProfile": ["coach", "guardian", "student", "user"],
  "me.getProgress": ["student", "guardian"],
  "me.getPromotions": ["student", "guardian"],
  "me.getSchedule": ["student", "guardian"],
  "me.getStudents": ["coach", "guardian", "student", "user"],
  "medical.get": [],
  "medical.getEmergencySummary": ["coach"],
  "medical.update": [],
  "memberships.create": [],
  "memberships.end": [],
  "memberships.get": [],
  "memberships.getHistory": [],
  "memberships.list": [],
  "memberships.pause": [],
  "memberships.resume": [],
  "memberships.updateTerms": [],
  "payments.get": [],
  "payments.list": [],
  "payments.record": [],
  "payments.reverse": [],
  "progress.getEligibility": ["student", "guardian", "coach"],
  "progress.getHistory": [],
  "progress.recordEvaluation": ["coach"],
  "promotions.complete": ["coach"],
  "promotions.correct": [],
  "promotions.list": [],
  "ranks.get": [],
  "ranks.list": [],
  "receipts.get": ["student", "guardian"],
  "receipts.list": ["student", "guardian"],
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
export const optIn: Partial<Record<Operation, (typeof grants)[number]>> = {
  "promotions.complete": "promotions.approve",
  "examinations.recordResult": "promotions.approve",
};
export const prerequisites: Partial<Record<Operation, Operation[]>> = {
  "examinations.recordResult": [
    "promotions.complete",
    "examinations.getRoster",
  ],
  "examinations.getGrades": ["examinations.getRoster"],
  "examinations.grade": ["examinations.getRoster"],
  "me.getExaminations": ["me.getPromotions"],
  "students.importBulk": ["students.create"],
  "enrollment.createBulk": ["enrollment.create"],
  "students.getProfile": [
    "students.get",
    "guardians.listForStudent",
    "memberships.list",
    "groups.list",
    "ranks.get",
  ],
  "guardians.listForStudent": ["contacts.get", "guardians.getStudents"],
  "classes.getAssignments": ["classes.get"],
  "me.getClasses": ["instructors.getSchedule"],
  "reports.attendance": ["students.list", "attendance.getSummary"],
  "reports.dashboard": ["students.list", "billing.getSummary", "classes.list"],
  "billing.getTransactions": ["payments.list", "fees.get"],
};
const editable = operations.filter(
  (op) => allowedRoles[op].length && !optIn[op],
);
export const permission = z.enum([...grants, ...editable]);
export function permitted(
  roles: string[],
  op: Operation,
  access: ReadonlySet<string>,
): boolean {
  if (roles.includes("admin")) return true;
  const required = optIn[op];
  return (
    allowedRoles[op].some((r) => roles.includes(r)) &&
    !access.has("deny:" + op) &&
    (!required || access.has(required)) &&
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
  const special = operations.find((key) => optIn[key] === i.permission);
  const op = special ?? (i.permission as Operation);
  const key = special ? i.permission : "deny:" + op;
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
        grant === Boolean(special)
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
