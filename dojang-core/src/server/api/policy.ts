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
  "milestones.list": ["coach", "staff", "student", "guardian"],
  "milestones.getProgress": ["staff", "coach", "student", "guardian"],
  "milestones.evaluate": [],
  "milestones.award": ["coach"],
  "milestones.revoke": [],
  "milestones.listBadges": ["coach", "staff", "student", "guardian"],
  "examinations.create": [],
  "examinations.createSeries": [],
  "examinations.endSeries": [],
  "examinations.listSeries": ["staff", "coach"],
  "examinations.list": ["staff", "coach"],
  "examinations.get": ["staff", "coach"],
  "examinations.reschedule": [],
  "examinations.cancel": [],
  "examinations.close": [],
  "examinations.setRule": [],
  "examinations.listRules": ["staff", "coach"],
  "examinations.assignExaminer": [],
  "examinations.removeExaminer": [],
  "examinations.register": ["staff"],
  "examinations.withdraw": [],
  "examinations.getRoster": ["staff", "coach"],
  "examinations.grade": ["coach"],
  "examinations.getGrades": ["staff", "coach"],
  "me.getExaminations": ["staff", "student", "guardian"],
  "examinations.recordResult": ["coach"],
  "fees.generateBulk": [],
  "enrollment.createBulk": ["staff"],
  "students.importBulk": ["staff"],
  "reports.dashboard": ["staff"],
  "reports.attendance": ["staff"],
  "billing.getTransactions": ["staff"],
  "audit.getJobHealth": [],
  "accounts.resendInvitation": [],
  "accounts.listInvitations": [],
  "guardians.update": [],
  "students.getProfile": ["staff"],
  "guardians.listForStudent": ["staff"],
  "classes.getAssignments": ["staff", "coach"],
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
  "attendance.closeWindow": ["coach", "staff"],
  "attendance.correct": ["coach", "staff"],
  "attendance.finalize": ["coach", "staff"],
  "attendance.getClassQr": ["coach", "staff"],
  "attendance.getRevisions": ["coach", "staff"],
  "attendance.getRoster": ["coach", "staff"],
  "attendance.getSummary": ["coach", "staff"],
  "attendance.openWindow": ["coach", "staff"],
  "attendance.record": ["coach", "staff"],
  "attendance.recordBulk": ["coach", "staff"],
  "attendance.scanStudentId": ["coach", "staff"],
  "attendance.selfCheckIn": ["student"],
  "audit.getOperation": [],
  "audit.getUserActivity": [],
  "audit.getVersions": [],
  "audit.list": [],
  "billing.getStatement": ["staff", "student", "guardian"],
  "billing.getStudentBalance": ["staff", "student", "guardian"],
  "billing.getSummary": ["staff"],
  "classes.assignGroup": ["staff"],
  "classes.assignInstructor": ["staff"],
  "classes.cancel": ["coach", "staff"],
  "classes.create": ["staff"],
  "classes.get": ["coach", "staff"],
  "classes.list": ["staff"],
  "classes.removeGroup": ["staff"],
  "classes.removeInstructor": ["staff"],
  "classes.reschedule": ["staff"],
  "classes.start": ["coach", "staff"],
  "competitions.getResults": ["staff"],
  "competitions.recordResult": ["staff"],
  "contacts.archive": ["staff"],
  "contacts.create": ["staff"],
  "contacts.get": ["staff"],
  "contacts.list": ["staff"],
  "contacts.restore": ["staff"],
  "contacts.update": ["staff"],
  "enrollment.create": ["staff"],
  "enrollment.getHistory": ["staff"],
  "enrollment.remove": ["staff"],
  "enrollment.transfer": ["staff"],
  "fees.adjust": [],
  "fees.generate": [],
  "fees.get": ["staff"],
  "fees.getOutstanding": ["staff"],
  "groups.archive": ["staff"],
  "groups.create": [],
  "groups.get": ["staff"],
  "groups.getRoster": ["staff"],
  "groups.list": ["staff"],
  "groups.restore": ["staff"],
  "groups.update": ["staff"],
  "guardians.getStudents": ["staff"],
  "guardians.link": [],
  "guardians.revokeAccess": [],
  "guardians.unlink": [],
  "identification.getStudentCard": ["staff", "student", "guardian"],
  "instructors.activate": [],
  "instructors.create": [],
  "instructors.deactivate": [],
  "instructors.getSchedule": ["coach", "staff"],
  "instructors.list": ["staff"],
  "me.getAttendance": ["staff", "student", "guardian"],
  "me.getCompetitions": ["staff", "student", "guardian"],
  "me.getPermissions": ["staff", "coach", "guardian", "student", "user"],
  "me.getProfile": ["staff", "coach", "guardian", "student", "user"],
  "me.getProgress": ["staff", "student", "guardian"],
  "me.getPromotions": ["staff", "student", "guardian"],
  "me.getSchedule": ["staff", "student", "guardian"],
  "me.getStudents": ["staff", "coach", "guardian", "student", "user"],
  "medical.get": ["staff"],
  "medical.getAccessHistory": [],
  "medical.getEmergencySummary": ["coach", "staff"],
  "medical.update": ["staff"],
  "memberships.create": ["staff"],
  "memberships.end": ["staff"],
  "memberships.get": ["staff"],
  "memberships.getHistory": ["staff"],
  "memberships.list": ["staff"],
  "memberships.pause": ["staff"],
  "memberships.resume": ["staff"],
  "memberships.updateTerms": ["staff"],
  "payments.get": ["staff"],
  "payments.list": ["staff"],
  "payments.record": ["staff"],
  "payments.reverse": [],
  "progress.getEligibility": ["staff", "student", "guardian", "coach"],
  "progress.getHistory": ["staff"],
  "progress.recordEvaluation": ["coach"],
  "promotions.complete": ["coach"],
  "promotions.correct": [],
  "promotions.list": ["staff"],
  "ranks.archive": [],
  "ranks.create": [],
  "ranks.get": ["staff"],
  "ranks.list": ["staff"],
  "ranks.reorder": [],
  "ranks.restore": [],
  "ranks.update": [],
  "receipts.get": ["staff", "student", "guardian"],
  "receipts.list": ["staff", "student", "guardian"],
  "requirements.archive": [],
  "requirements.create": [],
  "requirements.get": ["staff"],
  "requirements.list": ["staff"],
  "requirements.restore": [],
  "requirements.update": [],
  "schedules.archive": ["staff"],
  "schedules.create": ["staff"],
  "schedules.generate": ["staff"],
  "schedules.get": ["staff"],
  "schedules.list": ["staff"],
  "schedules.restore": ["staff"],
  "settings.get": ["staff"],
  "settings.initialize": [],
  "settings.update": [],
  "students.archive": ["staff"],
  "students.create": ["staff"],
  "students.get": ["staff", "student", "guardian"],
  "students.list": ["staff"],
  "students.restore": ["staff"],
  "students.update": ["staff"],
  "tournaments.archive": ["staff"],
  "tournaments.create": ["staff"],
  "tournaments.get": ["staff"],
  "tournaments.list": ["staff"],
  "tournaments.restore": ["staff"],
  "tournaments.update": ["staff"],
} as const;
export type Operation = keyof typeof allowedRoles;
export const operations = Object.keys(allowedRoles) as Operation[];
export const optIn: Partial<Record<Operation, (typeof grants)[number]>> = {
  "medical.get": "medical.read",
  "medical.update": "medical.update",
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
  if (op === "attendance.selfCheckIn" && !roles.includes("student"))
    return false;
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
