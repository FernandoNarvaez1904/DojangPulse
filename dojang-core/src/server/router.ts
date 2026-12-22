import { executeService } from "./services/result";
import {
  classesReschedule,
  classesRescheduleInput,
} from "./services/classes/actions/reschedule/reschedule";
import {
  membershipsUpdateTerms,
  membershipsUpdateTermsInput,
} from "./services/memberships/actions/update-terms/update-terms";
import {
  membershipsGetHistory,
  membershipsGetHistoryInput,
} from "./services/memberships/queries/get-history/get-history";
import {
  promotionsCorrect,
  promotionsCorrectInput,
} from "./services/promotions/actions/correct/correct";
import {
  promotionsList,
  promotionsListInput,
} from "./services/promotions/queries/list/list";
import {
  progressGetHistory,
  progressGetHistoryInput,
} from "./services/progress/queries/get-history/get-history";
import {
  ranksUpdate,
  ranksUpdateInput,
} from "./services/ranks/actions/update/update";
import {
  requirementsUpdate,
  requirementsUpdateInput,
} from "./services/requirements/actions/update/update";
import {
  contactsUpdate,
  contactsUpdateInput,
} from "./services/contacts/actions/update/update";
import {
  tournamentsUpdate,
  tournamentsUpdateInput,
} from "./services/tournaments/actions/update/update";
import {
  instructorsDeactivate,
  instructorsDeactivateInput,
} from "./services/instructors/actions/deactivate/deactivate";
import {
  instructorsActivate,
  instructorsActivateInput,
} from "./services/instructors/actions/activate/activate";
import {
  auditGetOperation,
  auditGetOperationInput,
} from "./services/audit/queries/get-operation/get-operation";
import {
  medicalGetAccessHistory,
  medicalGetAccessHistoryInput,
} from "./services/medical/queries/get-access-history/get-access-history";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import type { Auth } from "./lib/auth";
import type { Database } from "./db";
import type { RuntimeConfig } from "../env";
import { procedure } from "./permissions";
import type { Context } from "./services/core";
import {
  groupsList,
  groupsListInput,
} from "./services/groups/queries/list/list";
import {
  groupsCreate,
  groupsCreateInput,
} from "./services/groups/actions/create/create";
import {
  settingsGet,
  settingsGetInput,
} from "./services/settings/queries/get/get";
import {
  settingsInitialize,
  settingsInitializeInput,
} from "./services/settings/actions/initialize/initialize";
import {
  settingsUpdate,
  settingsUpdateInput,
} from "./services/settings/actions/update/update";
import { auditList, auditListInput } from "./services/audit/queries/list/list";
import {
  ranksCreate,
  ranksCreateInput,
} from "./services/ranks/actions/create/create";
import { ranksList, ranksListInput } from "./services/ranks/queries/list/list";
import {
  requirementsCreate,
  requirementsCreateInput,
} from "./services/requirements/actions/create/create";
import {
  requirementsList,
  requirementsListInput,
} from "./services/requirements/queries/list/list";
import {
  studentsCreate,
  studentsCreateInput,
} from "./services/students/actions/create/create";
import {
  studentsList,
  studentsListInput,
} from "./services/students/queries/list/list";
import {
  instructorsCreate,
  instructorsCreateInput,
} from "./services/instructors/actions/create/create";
import {
  instructorsList,
  instructorsListInput,
} from "./services/instructors/queries/list/list";
import {
  studentsGet,
  studentsGetInput,
} from "./services/students/queries/get/get";
import {
  studentsUpdate,
  studentsUpdateInput,
} from "./services/students/actions/update/update";
import {
  studentsArchive,
  studentsArchiveInput,
} from "./services/students/actions/archive/archive";
import {
  studentsRestore,
  studentsRestoreInput,
} from "./services/students/actions/restore/restore";
import {
  groupsArchive,
  groupsArchiveInput,
} from "./services/groups/actions/archive/archive";
import {
  groupsRestore,
  groupsRestoreInput,
} from "./services/groups/actions/restore/restore";
import {
  contactsArchive,
  contactsArchiveInput,
} from "./services/contacts/actions/archive/archive";
import {
  contactsRestore,
  contactsRestoreInput,
} from "./services/contacts/actions/restore/restore";
import {
  tournamentsArchive,
  tournamentsArchiveInput,
} from "./services/tournaments/actions/archive/archive";
import {
  tournamentsRestore,
  tournamentsRestoreInput,
} from "./services/tournaments/actions/restore/restore";
import {
  schedulesArchive,
  schedulesArchiveInput,
} from "./services/schedules/actions/archive/archive";
import {
  schedulesRestore,
  schedulesRestoreInput,
} from "./services/schedules/actions/restore/restore";
import {
  requirementsArchive,
  requirementsArchiveInput,
} from "./services/requirements/actions/archive/archive";
import {
  requirementsRestore,
  requirementsRestoreInput,
} from "./services/requirements/actions/restore/restore";
import {
  ranksArchive,
  ranksArchiveInput,
} from "./services/ranks/actions/archive/archive";
import {
  ranksRestore,
  ranksRestoreInput,
} from "./services/ranks/actions/restore/restore";
import {
  contactsCreate,
  contactsCreateInput,
} from "./services/contacts/actions/create/create";
import {
  contactsList,
  contactsListInput,
} from "./services/contacts/queries/list/list";
import {
  guardiansLink,
  guardiansLinkInput,
} from "./services/guardians/actions/link/link";
import {
  guardiansUnlink,
  guardiansUnlinkInput,
} from "./services/guardians/actions/unlink/unlink";
import {
  medicalUpdate,
  medicalUpdateInput,
} from "./services/medical/actions/update/update";
import {
  medicalGet,
  medicalGetInput,
} from "./services/medical/queries/get/get";
import {
  enrollmentCreate,
  enrollmentCreateInput,
} from "./services/enrollment/actions/create/create";
import {
  enrollmentRemove,
  enrollmentRemoveInput,
} from "./services/enrollment/actions/remove/remove";
import {
  enrollmentTransfer,
  enrollmentTransferInput,
} from "./services/enrollment/actions/transfer/transfer";
import {
  groupsGetRoster,
  groupsGetRosterInput,
} from "./services/groups/queries/get-roster/get-roster";
import {
  classesCreate,
  classesCreateInput,
} from "./services/classes/actions/create/create";
import {
  classesGet,
  classesGetInput,
} from "./services/classes/queries/get/get";
import {
  classesList,
  classesListInput,
} from "./services/classes/queries/list/list";
import {
  classesAssignInstructor,
  classesAssignInstructorInput,
} from "./services/classes/actions/assign-instructor/assign-instructor";
import {
  classesStart,
  classesStartInput,
} from "./services/classes/actions/start/start";
import {
  attendanceOpenWindow,
  attendanceOpenWindowInput,
} from "./services/attendance/actions/open-window/open-window";
import {
  attendanceCloseWindow,
  attendanceCloseWindowInput,
} from "./services/attendance/actions/close-window/close-window";
import {
  classesCancel,
  classesCancelInput,
} from "./services/classes/actions/cancel/cancel";
import {
  attendanceFinalize,
  attendanceFinalizeInput,
} from "./services/attendance/actions/finalize/finalize";
import {
  attendanceGetRoster,
  attendanceGetRosterInput,
} from "./services/attendance/queries/get-roster/get-roster";
import {
  attendanceRecord,
  attendanceRecordInput,
} from "./services/attendance/actions/record/record";
import {
  attendanceRecordBulk,
  attendanceRecordBulkInput,
} from "./services/attendance/actions/record-bulk/record-bulk";
import {
  attendanceScanStudentId,
  attendanceScanStudentIdInput,
} from "./services/attendance/actions/scan-student-id/scan-student-id";
import {
  attendanceCorrect,
  attendanceCorrectInput,
} from "./services/attendance/actions/correct/correct";
import {
  attendanceGetClassQr,
  attendanceGetClassQrInput,
} from "./services/attendance/queries/get-class-qr/get-class-qr";
import {
  attendanceSelfCheckIn,
  attendanceSelfCheckInInput,
} from "./services/attendance/actions/self-check-in/self-check-in";
import {
  identificationGetStudentCard,
  identificationGetStudentCardInput,
} from "./services/identification/queries/get-student-card/get-student-card";
import {
  membershipsCreate,
  membershipsCreateInput,
} from "./services/memberships/actions/create/create";
import {
  membershipsPause,
  membershipsPauseInput,
} from "./services/memberships/actions/pause/pause";
import {
  membershipsResume,
  membershipsResumeInput,
} from "./services/memberships/actions/resume/resume";
import {
  membershipsEnd,
  membershipsEndInput,
} from "./services/memberships/actions/end/end";
import {
  membershipsList,
  membershipsListInput,
} from "./services/memberships/queries/list/list";
import {
  feesGenerate,
  feesGenerateInput,
} from "./services/fees/actions/generate/generate";
import {
  paymentsRecord,
  paymentsRecordInput,
} from "./services/payments/actions/record/record";
import {
  paymentsReverse,
  paymentsReverseInput,
} from "./services/payments/actions/reverse/reverse";
import {
  feesAdjust,
  feesAdjustInput,
} from "./services/fees/actions/adjust/adjust";
import {
  billingGetStatement,
  billingGetStatementInput,
} from "./services/billing/queries/get-statement/get-statement";
import {
  billingGetStudentBalance,
  billingGetStudentBalanceInput,
} from "./services/billing/queries/get-student-balance/get-student-balance";
import {
  receiptsList,
  receiptsListInput,
} from "./services/receipts/queries/list/list";
import {
  receiptsGet,
  receiptsGetInput,
} from "./services/receipts/queries/get/get";
import {
  tournamentsCreate,
  tournamentsCreateInput,
} from "./services/tournaments/actions/create/create";
import {
  tournamentsList,
  tournamentsListInput,
} from "./services/tournaments/queries/list/list";
import {
  competitionsRecordResult,
  competitionsRecordResultInput,
} from "./services/competitions/actions/record-result/record-result";
import {
  progressRecordEvaluation,
  progressRecordEvaluationInput,
} from "./services/progress/actions/record-evaluation/record-evaluation";
import {
  promotionsComplete,
  promotionsCompleteInput,
} from "./services/promotions/actions/complete/complete";
import {
  meGetStudents,
  meGetStudentsInput,
} from "./services/me/queries/get-students/get-students";
import {
  meGetAttendance,
  meGetAttendanceInput,
} from "./services/me/queries/get-attendance/get-attendance";
import {
  meGetCompetitions,
  meGetCompetitionsInput,
} from "./services/me/queries/get-competitions/get-competitions";
import {
  meGetProgress,
  meGetProgressInput,
} from "./services/me/queries/get-progress/get-progress";
import {
  meGetPromotions,
  meGetPromotionsInput,
} from "./services/me/queries/get-promotions/get-promotions";
import {
  meGetSchedule,
  meGetScheduleInput,
} from "./services/me/queries/get-schedule/get-schedule";
import {
  accountsInvite,
  accountsInviteInput,
} from "./services/accounts/actions/invite/invite";
import {
  accountsRevokeInvitation,
  accountsRevokeInvitationInput,
} from "./services/accounts/actions/revoke-invitation/revoke-invitation";
import {
  accountsList,
  accountsListInput,
} from "./services/accounts/queries/list/list";
import {
  accountsSuspend,
  accountsSuspendInput,
} from "./services/accounts/actions/suspend/suspend";
import {
  accountsRestore,
  accountsRestoreInput,
} from "./services/accounts/actions/restore/restore";
import {
  accountsRevokeSessions,
  accountsRevokeSessionsInput,
} from "./services/accounts/actions/revoke-sessions/revoke-sessions";
import {
  guardiansRevokeAccess,
  guardiansRevokeAccessInput,
} from "./services/guardians/actions/revoke-access/revoke-access";
import {
  schedulesCreate,
  schedulesCreateInput,
} from "./services/schedules/actions/create/create";
import {
  schedulesList,
  schedulesListInput,
} from "./services/schedules/queries/list/list";
import {
  schedulesGenerate,
  schedulesGenerateInput,
} from "./services/schedules/actions/generate/generate";
import {
  medicalGetEmergencySummary,
  medicalGetEmergencySummaryInput,
} from "./services/medical/queries/get-emergency-summary/get-emergency-summary";
import {
  groupsUpdate,
  groupsUpdateInput,
} from "./services/groups/actions/update/update";
import {
  enrollmentGetHistory,
  enrollmentGetHistoryInput,
} from "./services/enrollment/queries/get-history/get-history";
import {
  attendanceGetSummary,
  attendanceGetSummaryInput,
} from "./services/attendance/queries/get-summary/get-summary";
import {
  attendanceGetRevisions,
  attendanceGetRevisionsInput,
} from "./services/attendance/queries/get-revisions/get-revisions";
import {
  progressGetEligibility,
  progressGetEligibilityInput,
} from "./services/progress/queries/get-eligibility/get-eligibility";
import {
  ranksReorder,
  ranksReorderInput,
} from "./services/ranks/actions/reorder/reorder";
import { ranksGet, ranksGetInput } from "./services/ranks/queries/get/get";
import {
  requirementsGet,
  requirementsGetInput,
} from "./services/requirements/queries/get/get";
import { groupsGet, groupsGetInput } from "./services/groups/queries/get/get";
import {
  contactsGet,
  contactsGetInput,
} from "./services/contacts/queries/get/get";
import {
  tournamentsGet,
  tournamentsGetInput,
} from "./services/tournaments/queries/get/get";
import {
  schedulesGet,
  schedulesGetInput,
} from "./services/schedules/queries/get/get";
import {
  membershipsGet,
  membershipsGetInput,
} from "./services/memberships/queries/get/get";
import { feesGet, feesGetInput } from "./services/fees/queries/get/get";
import {
  paymentsGet,
  paymentsGetInput,
} from "./services/payments/queries/get/get";
import {
  paymentsList,
  paymentsListInput,
} from "./services/payments/queries/list/list";
import {
  feesGetOutstanding,
  feesGetOutstandingInput,
} from "./services/fees/queries/get-outstanding/get-outstanding";
import {
  billingGetSummary,
  billingGetSummaryInput,
} from "./services/billing/queries/get-summary/get-summary";
import {
  competitionsGetResults,
  competitionsGetResultsInput,
} from "./services/competitions/queries/get-results/get-results";
import {
  instructorsGetSchedule,
  instructorsGetScheduleInput,
} from "./services/instructors/queries/get-schedule/get-schedule";
import {
  classesRemoveInstructor,
  classesRemoveInstructorInput,
} from "./services/classes/actions/remove-instructor/remove-instructor";
import {
  classesAssignGroup,
  classesAssignGroupInput,
} from "./services/classes/actions/assign-group/assign-group";
import {
  classesRemoveGroup,
  classesRemoveGroupInput,
} from "./services/classes/actions/remove-group/remove-group";
import {
  guardiansGetStudents,
  guardiansGetStudentsInput,
} from "./services/guardians/queries/get-students/get-students";
import {
  accountsGet,
  accountsGetInput,
} from "./services/accounts/queries/get/get";
import {
  auditGetVersions,
  auditGetVersionsInput,
} from "./services/audit/queries/get-versions/get-versions";
import {
  auditGetUserActivity,
  auditGetUserActivityInput,
} from "./services/audit/queries/get-user-activity/get-user-activity";
import {
  meGetProfile,
  meGetProfileInput,
} from "./services/me/queries/get-profile/get-profile";
import {
  accountsRevokeRole,
  accountsRevokeRoleInput,
} from "./services/accounts/actions/revoke-role/revoke-role";
import {
  accountsGrantPermission,
  accountsGrantPermissionInput,
} from "./services/accounts/actions/grant-permission/grant-permission";
import {
  accountsRevokePermission,
  accountsRevokePermissionInput,
} from "./services/accounts/actions/revoke-permission/revoke-permission";
import {
  meGetPermissions,
  meGetPermissionsInput,
} from "./services/me/queries/get-permissions/get-permissions";
export const health = () => ({ status: "ok" });
export function createRouter(db: Database, auth: Auth, config: RuntimeConfig) {
  function bind<S extends z.ZodType, R>(
    schema: S,
    run: (c: Context, i: z.output<S>) => Promise<R>,
  ) {
    return procedure.input(schema).handler(async ({ context, input, path }) => {
      const session = await auth.api.getSession({ headers: context.headers });
      if (!session) throw new ORPCError("UNAUTHORIZED");
      if (
        session.user.banned ||
        (session.user.role?.split(",").includes("admin") &&
          !session.user.twoFactorEnabled)
      )
        throw new ORPCError("FORBIDDEN");
      const requestId = crypto.randomUUID(),
        start = Date.now();
      try {
        const result = await executeService(() =>
          run(
            {
              db,
              config,
              userId: session.user.id,
              roles: session.user.role?.split(",") ?? [],
              requestId,
            },
            input as z.output<S>,
          ),
        );
        if (!result.success)
          throw new ORPCError(result.code, { message: result.message });
        return result.data;
      } catch (e) {
        if (e instanceof ORPCError) throw e;
        console.error({
          requestId,
          path,
          error: e instanceof Error ? e.name : "unknown",
        });
        throw new ORPCError("INTERNAL_SERVER_ERROR");
      } finally {
        console.info({ requestId, path, durationMs: Date.now() - start });
      }
    });
  }
  return {
    health: procedure.handler(health),
    groups: {
      list: bind(groupsListInput, groupsList),
      create: bind(groupsCreateInput, groupsCreate),
      archive: bind(groupsArchiveInput, groupsArchive),
      restore: bind(groupsRestoreInput, groupsRestore),
      getRoster: bind(groupsGetRosterInput, groupsGetRoster),
      update: bind(groupsUpdateInput, groupsUpdate),
      get: bind(groupsGetInput, groupsGet),
    },
    settings: {
      get: bind(settingsGetInput, settingsGet),
      initialize: bind(settingsInitializeInput, settingsInitialize),
      update: bind(settingsUpdateInput, settingsUpdate),
    },
    audit: {
      getOperation: bind(auditGetOperationInput, auditGetOperation),
      list: bind(auditListInput, auditList),
      getVersions: bind(auditGetVersionsInput, auditGetVersions),
      getUserActivity: bind(auditGetUserActivityInput, auditGetUserActivity),
    },
    ranks: {
      update: bind(ranksUpdateInput, ranksUpdate),
      create: bind(ranksCreateInput, ranksCreate),
      list: bind(ranksListInput, ranksList),
      archive: bind(ranksArchiveInput, ranksArchive),
      restore: bind(ranksRestoreInput, ranksRestore),
      reorder: bind(ranksReorderInput, ranksReorder),
      get: bind(ranksGetInput, ranksGet),
    },
    requirements: {
      update: bind(requirementsUpdateInput, requirementsUpdate),
      create: bind(requirementsCreateInput, requirementsCreate),
      list: bind(requirementsListInput, requirementsList),
      archive: bind(requirementsArchiveInput, requirementsArchive),
      restore: bind(requirementsRestoreInput, requirementsRestore),
      get: bind(requirementsGetInput, requirementsGet),
    },
    students: {
      create: bind(studentsCreateInput, studentsCreate),
      list: bind(studentsListInput, studentsList),
      get: bind(studentsGetInput, studentsGet),
      update: bind(studentsUpdateInput, studentsUpdate),
      archive: bind(studentsArchiveInput, studentsArchive),
      restore: bind(studentsRestoreInput, studentsRestore),
    },
    instructors: {
      deactivate: bind(instructorsDeactivateInput, instructorsDeactivate),
      activate: bind(instructorsActivateInput, instructorsActivate),
      create: bind(instructorsCreateInput, instructorsCreate),
      list: bind(instructorsListInput, instructorsList),
      getSchedule: bind(instructorsGetScheduleInput, instructorsGetSchedule),
    },
    contacts: {
      update: bind(contactsUpdateInput, contactsUpdate),
      archive: bind(contactsArchiveInput, contactsArchive),
      restore: bind(contactsRestoreInput, contactsRestore),
      create: bind(contactsCreateInput, contactsCreate),
      list: bind(contactsListInput, contactsList),
      get: bind(contactsGetInput, contactsGet),
    },
    tournaments: {
      update: bind(tournamentsUpdateInput, tournamentsUpdate),
      archive: bind(tournamentsArchiveInput, tournamentsArchive),
      restore: bind(tournamentsRestoreInput, tournamentsRestore),
      create: bind(tournamentsCreateInput, tournamentsCreate),
      list: bind(tournamentsListInput, tournamentsList),
      get: bind(tournamentsGetInput, tournamentsGet),
    },
    schedules: {
      archive: bind(schedulesArchiveInput, schedulesArchive),
      restore: bind(schedulesRestoreInput, schedulesRestore),
      create: bind(schedulesCreateInput, schedulesCreate),
      list: bind(schedulesListInput, schedulesList),
      generate: bind(schedulesGenerateInput, schedulesGenerate),
      get: bind(schedulesGetInput, schedulesGet),
    },
    guardians: {
      link: bind(guardiansLinkInput, guardiansLink),
      unlink: bind(guardiansUnlinkInput, guardiansUnlink),
      revokeAccess: bind(guardiansRevokeAccessInput, guardiansRevokeAccess),
      getStudents: bind(guardiansGetStudentsInput, guardiansGetStudents),
    },
    medical: {
      getAccessHistory: bind(
        medicalGetAccessHistoryInput,
        medicalGetAccessHistory,
      ),
      update: bind(medicalUpdateInput, medicalUpdate),
      get: bind(medicalGetInput, medicalGet),
      getEmergencySummary: bind(
        medicalGetEmergencySummaryInput,
        medicalGetEmergencySummary,
      ),
    },
    enrollment: {
      create: bind(enrollmentCreateInput, enrollmentCreate),
      remove: bind(enrollmentRemoveInput, enrollmentRemove),
      transfer: bind(enrollmentTransferInput, enrollmentTransfer),
      getHistory: bind(enrollmentGetHistoryInput, enrollmentGetHistory),
    },
    classes: {
      reschedule: bind(classesRescheduleInput, classesReschedule),
      create: bind(classesCreateInput, classesCreate),
      get: bind(classesGetInput, classesGet),
      list: bind(classesListInput, classesList),
      assignInstructor: bind(
        classesAssignInstructorInput,
        classesAssignInstructor,
      ),
      start: bind(classesStartInput, classesStart),
      cancel: bind(classesCancelInput, classesCancel),
      removeInstructor: bind(
        classesRemoveInstructorInput,
        classesRemoveInstructor,
      ),
      assignGroup: bind(classesAssignGroupInput, classesAssignGroup),
      removeGroup: bind(classesRemoveGroupInput, classesRemoveGroup),
    },
    attendance: {
      openWindow: bind(attendanceOpenWindowInput, attendanceOpenWindow),
      closeWindow: bind(attendanceCloseWindowInput, attendanceCloseWindow),
      finalize: bind(attendanceFinalizeInput, attendanceFinalize),
      getRoster: bind(attendanceGetRosterInput, attendanceGetRoster),
      record: bind(attendanceRecordInput, attendanceRecord),
      recordBulk: bind(attendanceRecordBulkInput, attendanceRecordBulk),
      scanStudentId: bind(
        attendanceScanStudentIdInput,
        attendanceScanStudentId,
      ),
      correct: bind(attendanceCorrectInput, attendanceCorrect),
      getClassQr: bind(attendanceGetClassQrInput, attendanceGetClassQr),
      selfCheckIn: bind(attendanceSelfCheckInInput, attendanceSelfCheckIn),
      getSummary: bind(attendanceGetSummaryInput, attendanceGetSummary),
      getRevisions: bind(attendanceGetRevisionsInput, attendanceGetRevisions),
    },
    identification: {
      getStudentCard: bind(
        identificationGetStudentCardInput,
        identificationGetStudentCard,
      ),
    },
    memberships: {
      updateTerms: bind(membershipsUpdateTermsInput, membershipsUpdateTerms),
      getHistory: bind(membershipsGetHistoryInput, membershipsGetHistory),
      create: bind(membershipsCreateInput, membershipsCreate),
      pause: bind(membershipsPauseInput, membershipsPause),
      resume: bind(membershipsResumeInput, membershipsResume),
      end: bind(membershipsEndInput, membershipsEnd),
      list: bind(membershipsListInput, membershipsList),
      get: bind(membershipsGetInput, membershipsGet),
    },
    fees: {
      generate: bind(feesGenerateInput, feesGenerate),
      adjust: bind(feesAdjustInput, feesAdjust),
      get: bind(feesGetInput, feesGet),
      getOutstanding: bind(feesGetOutstandingInput, feesGetOutstanding),
    },
    payments: {
      record: bind(paymentsRecordInput, paymentsRecord),
      reverse: bind(paymentsReverseInput, paymentsReverse),
      get: bind(paymentsGetInput, paymentsGet),
      list: bind(paymentsListInput, paymentsList),
    },
    billing: {
      getStatement: bind(billingGetStatementInput, billingGetStatement),
      getStudentBalance: bind(
        billingGetStudentBalanceInput,
        billingGetStudentBalance,
      ),
      getSummary: bind(billingGetSummaryInput, billingGetSummary),
    },
    receipts: {
      list: bind(receiptsListInput, receiptsList),
      get: bind(receiptsGetInput, receiptsGet),
    },
    competitions: {
      recordResult: bind(
        competitionsRecordResultInput,
        competitionsRecordResult,
      ),
      getResults: bind(competitionsGetResultsInput, competitionsGetResults),
    },
    progress: {
      getHistory: bind(progressGetHistoryInput, progressGetHistory),
      recordEvaluation: bind(
        progressRecordEvaluationInput,
        progressRecordEvaluation,
      ),
      getEligibility: bind(progressGetEligibilityInput, progressGetEligibility),
    },
    promotions: {
      correct: bind(promotionsCorrectInput, promotionsCorrect),
      list: bind(promotionsListInput, promotionsList),
      complete: bind(promotionsCompleteInput, promotionsComplete),
    },
    me: {
      getStudents: bind(meGetStudentsInput, meGetStudents),
      getAttendance: bind(meGetAttendanceInput, meGetAttendance),
      getCompetitions: bind(meGetCompetitionsInput, meGetCompetitions),
      getProgress: bind(meGetProgressInput, meGetProgress),
      getPromotions: bind(meGetPromotionsInput, meGetPromotions),
      getSchedule: bind(meGetScheduleInput, meGetSchedule),
      getProfile: bind(meGetProfileInput, meGetProfile),
      getPermissions: bind(meGetPermissionsInput, meGetPermissions),
    },
    accounts: {
      invite: bind(accountsInviteInput, accountsInvite),
      revokeInvitation: bind(
        accountsRevokeInvitationInput,
        accountsRevokeInvitation,
      ),
      list: bind(accountsListInput, accountsList),
      suspend: bind(accountsSuspendInput, accountsSuspend),
      restore: bind(accountsRestoreInput, accountsRestore),
      revokeSessions: bind(accountsRevokeSessionsInput, accountsRevokeSessions),
      get: bind(accountsGetInput, accountsGet),
      revokeRole: bind(accountsRevokeRoleInput, accountsRevokeRole),
      grantPermission: bind(
        accountsGrantPermissionInput,
        accountsGrantPermission,
      ),
      revokePermission: bind(
        accountsRevokePermissionInput,
        accountsRevokePermission,
      ),
    },
  };
}
