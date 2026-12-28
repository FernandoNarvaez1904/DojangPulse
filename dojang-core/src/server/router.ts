import { visibility } from "../lib/card-visibility";
import {
  meGetCardVisibility,
  meGetCardVisibilityInput,
} from "./services/me/queries/get-card-visibility/get-card-visibility";
import {
  meUpdateCardVisibility,
  meUpdateCardVisibilityInput,
} from "./services/me/actions/update-card-visibility/update-card-visibility";
import {
  schedulesUpdate,
  schedulesUpdateInput,
} from "./services/schedules/actions/update/update";
import {
  meGetHistory,
  meGetHistoryInput,
} from "./services/me/queries/get-history/get-history";
import {
  attendanceReviewAbsence,
  attendanceReviewAbsenceInput,
} from "./services/attendance/actions/review-absence/review-absence";
import {
  attendanceListAbsences,
  attendanceListAbsencesInput,
} from "./services/attendance/queries/list-absences/list-absences";
import {
  attendanceRequestAbsence,
  attendanceRequestAbsenceInput,
} from "./services/attendance/actions/request-absence/request-absence";
import {
  meGetMedical,
  meGetMedicalInput,
} from "./services/me/queries/get-medical/get-medical";
import {
  meUpdateMedical,
  meUpdateMedicalInput,
} from "./services/me/actions/update-medical/update-medical";
import {
  enrollmentCreateBulk,
  enrollmentCreateBulkInput,
} from "./services/enrollment/actions/create-bulk/create-bulk";
import {
  studentsImportBulk,
  studentsImportBulkInput,
} from "./services/students/actions/import-bulk/import-bulk";
import {
  reportsDashboard,
  reportsDashboardInput,
} from "./services/reports/queries/dashboard/dashboard";
import {
  reportsAttendance,
  reportsAttendanceInput,
} from "./services/reports/queries/attendance/attendance";
import {
  accountsResendInvitation,
  accountsResendInvitationInput,
} from "./services/accounts/actions/resend-invitation/resend-invitation";
import {
  accountsListInvitations,
  accountsListInvitationsInput,
} from "./services/accounts/queries/list-invitations/list-invitations";
import {
  guardiansUpdate,
  guardiansUpdateInput,
} from "./services/guardians/actions/update/update";
import {
  studentsGetProfile,
  studentsGetProfileInput,
} from "./services/students/queries/get-profile/get-profile";
import {
  guardiansListForStudent,
  guardiansListForStudentInput,
} from "./services/guardians/queries/list-for-student/list-for-student";
import type { InferSchemaInput } from "@orpc/server";
import * as dto from "./api/dto";
import { authorize, type Operation } from "./api/policy";
import { authenticate } from "./api/session";
import { position, project } from "./api/project";
export type Contracts = Map<Operation, { input: z.ZodType; output: z.ZodType }>;
import { executeService } from "./services/result";
import {
  classesReschedule,
  classesRescheduleInput,
} from "./services/classes/actions/reschedule/reschedule";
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
  requirementsUpdate,
  requirementsUpdateInput,
} from "./services/requirements/actions/update/update";
import {
  contactsUpdate,
  contactsUpdateInput,
} from "./services/contacts/actions/update/update";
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
  classesStart,
  classesStartInput,
} from "./services/classes/actions/start/start";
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
  identificationRotateCard,
  identificationRotateCardInput,
} from "./services/identification/actions/rotate-card/rotate-card";
import {
  identificationGetStudentCard,
  identificationGetStudentCardInput,
} from "./services/identification/queries/get-student-card/get-student-card";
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
  schedulesGet,
  schedulesGetInput,
} from "./services/schedules/queries/get/get";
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
  meGetPortalContext,
  meGetPortalContextInput,
} from "./services/me/queries/get-portal-context/get-portal-context";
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
import {
  examinationsCreate,
  examinationsCreateInput,
} from "./services/examinations/actions/create/create";
import {
  examinationsCreateSeries,
  examinationsCreateSeriesInput,
} from "./services/examinations/actions/create-series/create-series";
import {
  examinationsEndSeries,
  examinationsEndSeriesInput,
} from "./services/examinations/actions/end-series/end-series";
import {
  examinationsListSeries,
  examinationsListSeriesInput,
} from "./services/examinations/queries/list-series/list-series";
import {
  examinationsList,
  examinationsListInput,
} from "./services/examinations/queries/list/list";
import {
  examinationsGet,
  examinationsGetInput,
} from "./services/examinations/queries/get/get";
import {
  examinationsReschedule,
  examinationsRescheduleInput,
} from "./services/examinations/actions/reschedule/reschedule";
import {
  examinationsCancel,
  examinationsCancelInput,
} from "./services/examinations/actions/cancel/cancel";
import {
  examinationsClose,
  examinationsCloseInput,
} from "./services/examinations/actions/close/close";
import {
  examinationsSetRule,
  examinationsSetRuleInput,
} from "./services/examinations/actions/set-rule/set-rule";
import {
  examinationsListRules,
  examinationsListRulesInput,
} from "./services/examinations/queries/list-rules/list-rules";
import {
  examinationsRegister,
  examinationsRegisterInput,
} from "./services/examinations/actions/register/register";
import {
  examinationsWithdraw,
  examinationsWithdrawInput,
} from "./services/examinations/actions/withdraw/withdraw";
import {
  examinationsGetRoster,
  examinationsGetRosterInput,
} from "./services/examinations/queries/get-roster/get-roster";
import {
  examinationsGrade,
  examinationsGradeInput,
} from "./services/examinations/actions/grade/grade";
import {
  examinationsGetGrades,
  examinationsGetGradesInput,
} from "./services/examinations/queries/get-grades/get-grades";
import {
  meGetExaminations,
  meGetExaminationsInput,
} from "./services/me/queries/get-examinations/get-examinations";
import {
  examinationsRecordResult,
  examinationsRecordResultInput,
} from "./services/examinations/actions/record-result/record-result";
import {
  milestonesCreate,
  milestonesCreateInput,
} from "./services/milestones/actions/create/create";
import {
  milestonesArchive,
  milestonesArchiveInput,
} from "./services/milestones/actions/archive/archive";
import {
  milestonesList,
  milestonesListInput,
} from "./services/milestones/queries/list/list";
import {
  milestonesGetProgress,
  milestonesGetProgressInput,
} from "./services/milestones/queries/get-progress/get-progress";
import {
  milestonesEvaluate,
  milestonesEvaluateInput,
} from "./services/milestones/actions/evaluate/evaluate";
import {
  milestonesAward,
  milestonesAwardInput,
} from "./services/milestones/actions/award/award";
import {
  milestonesRevoke,
  milestonesRevokeInput,
} from "./services/milestones/actions/revoke/revoke";
import {
  milestonesListBadges,
  milestonesListBadgesInput,
} from "./services/milestones/queries/list-badges/list-badges";
export const health = () => ({ status: "ok" });
export function createRouter(
  db: Database,
  auth: Auth,
  config: RuntimeConfig,
  contracts?: Contracts,
) {
  function bind<S extends z.ZodType, R, O extends z.ZodType>(
    op: Operation,
    schema: S,
    run: (c: Context, i: z.output<S>) => Promise<R>,
    output: O,
  ) {
    contracts?.set(op, { input: schema, output });
    return procedure
      .input(schema)
      .output(output)
      .handler(async ({ context, input, path }) => {
        const c = await authenticate(auth, context.headers, db, config);
        const { requestId } = c,
          start = Date.now();
        try {
          await authorize(c, op);
          const args = input as Record<string, unknown>;
          c.position = await position(c, op, args);
          const result = await executeService(() =>
            run(c, input as z.output<S>),
          );
          if (!result.success)
            throw new ORPCError(result.code, {
              message: result.message,
              data: { reason: result.reason, requestId },
            });
          return (await project(
            c,
            op,
            args,
            output,
            result.data,
          )) as InferSchemaInput<O>;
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
    milestones: {
      create: bind(
        "milestones.create",
        milestonesCreateInput,
        milestonesCreate,
        dto.created,
      ),
      archive: bind(
        "milestones.archive",
        milestonesArchiveInput,
        milestonesArchive,
        dto.ack,
      ),
      list: bind(
        "milestones.list",
        milestonesListInput,
        milestonesList,
        dto.list(dto.milestone),
      ),
      getProgress: bind(
        "milestones.getProgress",
        milestonesGetProgressInput,
        milestonesGetProgress,
        dto.milestoneProgress,
      ),
      evaluate: bind(
        "milestones.evaluate",
        milestonesEvaluateInput,
        milestonesEvaluate,
        dto.badgeCount,
      ),
      award: bind(
        "milestones.award",
        milestonesAwardInput,
        milestonesAward,
        dto.badgeCount,
      ),
      revoke: bind(
        "milestones.revoke",
        milestonesRevokeInput,
        milestonesRevoke,
        dto.ack,
      ),
      listBadges: bind(
        "milestones.listBadges",
        milestonesListBadgesInput,
        milestonesListBadges,
        dto.list(dto.badge),
      ),
    },
    examinations: {
      create: bind(
        "examinations.create",
        examinationsCreateInput,
        examinationsCreate,
        dto.created,
      ),
      createSeries: bind(
        "examinations.createSeries",
        examinationsCreateSeriesInput,
        examinationsCreateSeries,
        dto.created,
      ),
      endSeries: bind(
        "examinations.endSeries",
        examinationsEndSeriesInput,
        examinationsEndSeries,
        dto.ack,
      ),
      listSeries: bind(
        "examinations.listSeries",
        examinationsListSeriesInput,
        examinationsListSeries,
        dto.list(dto.examSeries),
      ),
      list: bind(
        "examinations.list",
        examinationsListInput,
        examinationsList,
        dto.list(dto.exam),
      ),
      get: bind(
        "examinations.get",
        examinationsGetInput,
        examinationsGet,
        dto.examDetail,
      ),
      reschedule: bind(
        "examinations.reschedule",
        examinationsRescheduleInput,
        examinationsReschedule,
        dto.ack,
      ),
      cancel: bind(
        "examinations.cancel",
        examinationsCancelInput,
        examinationsCancel,
        dto.ack,
      ),
      close: bind(
        "examinations.close",
        examinationsCloseInput,
        examinationsClose,
        dto.ack,
      ),
      setRule: bind(
        "examinations.setRule",
        examinationsSetRuleInput,
        examinationsSetRule,
        dto.revision,
      ),
      listRules: bind(
        "examinations.listRules",
        examinationsListRulesInput,
        examinationsListRules,
        dto.list(dto.examRule),
      ),
      register: bind(
        "examinations.register",
        examinationsRegisterInput,
        examinationsRegister,
        dto.ack,
      ),
      withdraw: bind(
        "examinations.withdraw",
        examinationsWithdrawInput,
        examinationsWithdraw,
        dto.ack,
      ),
      getRoster: bind(
        "examinations.getRoster",
        examinationsGetRosterInput,
        examinationsGetRoster,
        dto.list(dto.examCandidate),
      ),
      grade: bind(
        "examinations.grade",
        examinationsGradeInput,
        examinationsGrade,
        dto.examScore,
      ),
      getGrades: bind(
        "examinations.getGrades",
        examinationsGetGradesInput,
        examinationsGetGrades,
        dto.list(dto.examGrade),
      ),
      recordResult: bind(
        "examinations.recordResult",
        examinationsRecordResultInput,
        examinationsRecordResult,
        dto.created,
      ),
    },
    reports: {
      dashboard: bind(
        "reports.dashboard",
        reportsDashboardInput,
        reportsDashboard,
        dto.dashboard,
      ),

      attendance: bind(
        "reports.attendance",
        reportsAttendanceInput,
        reportsAttendance,
        dto.list(dto.attendanceReport),
      ),
    },
    groups: {
      list: bind(
        "groups.list",
        groupsListInput,
        groupsList,
        dto.list(dto.groupSummary),
      ),
      create: bind("groups.create", groupsCreateInput, groupsCreate, dto.group),
      archive: bind(
        "groups.archive",
        groupsArchiveInput,
        groupsArchive,
        dto.ack,
      ),
      restore: bind(
        "groups.restore",
        groupsRestoreInput,
        groupsRestore,
        dto.ack,
      ),
      getRoster: bind(
        "groups.getRoster",
        groupsGetRosterInput,
        groupsGetRoster,
        dto.list(dto.studentName),
      ),
      update: bind("groups.update", groupsUpdateInput, groupsUpdate, dto.ack),
      get: bind("groups.get", groupsGetInput, groupsGet, dto.groupRecord),
    },
    settings: {
      get: bind("settings.get", settingsGetInput, settingsGet, dto.settings),
      initialize: bind(
        "settings.initialize",
        settingsInitializeInput,
        settingsInitialize,
        dto.ack,
      ),
      update: bind(
        "settings.update",
        settingsUpdateInput,
        settingsUpdate,
        dto.ack,
      ),
    },
    ranks: {
      list: bind("ranks.list", ranksListInput, ranksList, dto.list(dto.rank)),
      get: bind("ranks.get", ranksGetInput, ranksGet, dto.rank),
    },
    requirements: {
      update: bind(
        "requirements.update",
        requirementsUpdateInput,
        requirementsUpdate,
        dto.ack,
      ),
      create: bind(
        "requirements.create",
        requirementsCreateInput,
        requirementsCreate,
        dto.created,
      ),
      list: bind(
        "requirements.list",
        requirementsListInput,
        requirementsList,
        dto.list(dto.requirement),
      ),
      archive: bind(
        "requirements.archive",
        requirementsArchiveInput,
        requirementsArchive,
        dto.ack,
      ),
      restore: bind(
        "requirements.restore",
        requirementsRestoreInput,
        requirementsRestore,
        dto.ack,
      ),
      get: bind(
        "requirements.get",
        requirementsGetInput,
        requirementsGet,
        dto.requirement,
      ),
    },
    students: {
      importBulk: bind(
        "students.importBulk",
        studentsImportBulkInput,
        studentsImportBulk,
        dto.imported,
      ),

      getProfile: bind(
        "students.getProfile",
        studentsGetProfileInput,
        studentsGetProfile,
        dto.studentProfile,
      ),

      create: bind(
        "students.create",
        studentsCreateInput,
        studentsCreate,
        dto.person,
      ),
      list: bind(
        "students.list",
        studentsListInput,
        studentsList,
        dto.list(dto.directoryStudent),
      ),
      get: bind("students.get", studentsGetInput, studentsGet, dto.details),
      update: bind(
        "students.update",
        studentsUpdateInput,
        studentsUpdate,
        dto.revision,
      ),
      archive: bind(
        "students.archive",
        studentsArchiveInput,
        studentsArchive,
        dto.ack,
      ),
      restore: bind(
        "students.restore",
        studentsRestoreInput,
        studentsRestore,
        dto.ack,
      ),
    },
    contacts: {
      update: bind(
        "contacts.update",
        contactsUpdateInput,
        contactsUpdate,
        dto.ack,
      ),
      archive: bind(
        "contacts.archive",
        contactsArchiveInput,
        contactsArchive,
        dto.ack,
      ),
      restore: bind(
        "contacts.restore",
        contactsRestoreInput,
        contactsRestore,
        dto.ack,
      ),
      create: bind(
        "contacts.create",
        contactsCreateInput,
        contactsCreate,
        dto.created,
      ),
      list: bind(
        "contacts.list",
        contactsListInput,
        contactsList,
        dto.list(dto.contact),
      ),
      get: bind("contacts.get", contactsGetInput, contactsGet, dto.contact),
    },
    schedules: {
      update: bind(
        "schedules.update",
        schedulesUpdateInput,
        schedulesUpdate,
        dto.ack,
      ),
      archive: bind(
        "schedules.archive",
        schedulesArchiveInput,
        schedulesArchive,
        dto.ack,
      ),
      restore: bind(
        "schedules.restore",
        schedulesRestoreInput,
        schedulesRestore,
        dto.ack,
      ),
      create: bind(
        "schedules.create",
        schedulesCreateInput,
        schedulesCreate,
        dto.created,
      ),
      list: bind(
        "schedules.list",
        schedulesListInput,
        schedulesList,
        dto.list(dto.schedule),
      ),
      generate: bind(
        "schedules.generate",
        schedulesGenerateInput,
        schedulesGenerate,
        dto.ack,
      ),
      get: bind("schedules.get", schedulesGetInput, schedulesGet, dto.schedule),
    },
    guardians: {
      update: bind(
        "guardians.update",
        guardiansUpdateInput,
        guardiansUpdate,
        dto.ack,
      ),

      listForStudent: bind(
        "guardians.listForStudent",
        guardiansListForStudentInput,
        guardiansListForStudent,
        dto.list(dto.guardianContact),
      ),

      link: bind("guardians.link", guardiansLinkInput, guardiansLink, dto.ack),
      unlink: bind(
        "guardians.unlink",
        guardiansUnlinkInput,
        guardiansUnlink,
        dto.ack,
      ),
      revokeAccess: bind(
        "guardians.revokeAccess",
        guardiansRevokeAccessInput,
        guardiansRevokeAccess,
        dto.ack,
      ),
      getStudents: bind(
        "guardians.getStudents",
        guardiansGetStudentsInput,
        guardiansGetStudents,
        dto.list(dto.guardian),
      ),
    },
    medical: {
      update: bind(
        "medical.update",
        medicalUpdateInput,
        medicalUpdate,
        dto.ack,
      ),
      get: bind("medical.get", medicalGetInput, medicalGet, dto.medical),
      getEmergencySummary: bind(
        "medical.getEmergencySummary",
        medicalGetEmergencySummaryInput,
        medicalGetEmergencySummary,
        dto.list(dto.emergency),
      ),
    },
    enrollment: {
      createBulk: bind(
        "enrollment.createBulk",
        enrollmentCreateBulkInput,
        enrollmentCreateBulk,
        dto.bulk,
      ),

      create: bind(
        "enrollment.create",
        enrollmentCreateInput,
        enrollmentCreate,
        dto.ack,
      ),
      remove: bind(
        "enrollment.remove",
        enrollmentRemoveInput,
        enrollmentRemove,
        dto.ack,
      ),
      transfer: bind(
        "enrollment.transfer",
        enrollmentTransferInput,
        enrollmentTransfer,
        dto.ack,
      ),
      getHistory: bind(
        "enrollment.getHistory",
        enrollmentGetHistoryInput,
        enrollmentGetHistory,
        dto.list(dto.enrollment),
      ),
    },
    classes: {
      reschedule: bind(
        "classes.reschedule",
        classesRescheduleInput,
        classesReschedule,
        dto.ack,
      ),
      create: bind(
        "classes.create",
        classesCreateInput,
        classesCreate,
        dto.created,
      ),
      get: bind("classes.get", classesGetInput, classesGet, dto.lesson),
      list: bind(
        "classes.list",
        classesListInput,
        classesList,
        dto.list(dto.namedSession),
      ),
      start: bind("classes.start", classesStartInput, classesStart, dto.ack),
      cancel: bind(
        "classes.cancel",
        classesCancelInput,
        classesCancel,
        dto.ack,
      ),
      assignGroup: bind(
        "classes.assignGroup",
        classesAssignGroupInput,
        classesAssignGroup,
        dto.ack,
      ),
      removeGroup: bind(
        "classes.removeGroup",
        classesRemoveGroupInput,
        classesRemoveGroup,
        dto.ack,
      ),
    },
    attendance: {
      reviewAbsence: bind(
        "attendance.reviewAbsence",
        attendanceReviewAbsenceInput,
        attendanceReviewAbsence,
        dto.ack,
      ),
      listAbsences: bind(
        "attendance.listAbsences",
        attendanceListAbsencesInput,
        attendanceListAbsences,
        dto.list(dto.absence),
      ),
      requestAbsence: bind(
        "attendance.requestAbsence",
        attendanceRequestAbsenceInput,
        attendanceRequestAbsence,
        dto.ack,
      ),
      finalize: bind(
        "attendance.finalize",
        attendanceFinalizeInput,
        attendanceFinalize,
        dto.ack,
      ),
      getRoster: bind(
        "attendance.getRoster",
        attendanceGetRosterInput,
        attendanceGetRoster,
        dto.list(dto.roster),
      ),
      record: bind(
        "attendance.record",
        attendanceRecordInput,
        attendanceRecord,
        dto.mark,
      ),
      recordBulk: bind(
        "attendance.recordBulk",
        attendanceRecordBulkInput,
        attendanceRecordBulk,
        dto.bulk,
      ),
      scanStudentId: bind(
        "attendance.scanStudentId",
        attendanceScanStudentIdInput,
        attendanceScanStudentId,
        dto.mark,
      ),
      correct: bind(
        "attendance.correct",
        attendanceCorrectInput,
        attendanceCorrect,
        dto.revision,
      ),
      getSummary: bind(
        "attendance.getSummary",
        attendanceGetSummaryInput,
        attendanceGetSummary,
        dto.list(dto.attendanceSummary),
      ),
      getRevisions: bind(
        "attendance.getRevisions",
        attendanceGetRevisionsInput,
        attendanceGetRevisions,
        dto.list(dto.change),
      ),
    },
    identification: {
      rotateCard: bind(
        "identification.rotateCard",
        identificationRotateCardInput,
        identificationRotateCard,
        dto.ack,
      ),
      getStudentCard: bind(
        "identification.getStudentCard",
        identificationGetStudentCardInput,
        identificationGetStudentCard,
        dto.card,
      ),
    },
    progress: {
      getHistory: bind(
        "progress.getHistory",
        progressGetHistoryInput,
        progressGetHistory,
        dto.list(dto.progressHistory),
      ),
      recordEvaluation: bind(
        "progress.recordEvaluation",
        progressRecordEvaluationInput,
        progressRecordEvaluation,
        dto.evaluation,
      ),
      getEligibility: bind(
        "progress.getEligibility",
        progressGetEligibilityInput,
        progressGetEligibility,
        dto.eligibility,
      ),
    },
    promotions: {
      correct: bind(
        "promotions.correct",
        promotionsCorrectInput,
        promotionsCorrect,
        dto.ack,
      ),
      list: bind(
        "promotions.list",
        promotionsListInput,
        promotionsList,
        dto.list(dto.promotion),
      ),
      complete: bind(
        "promotions.complete",
        promotionsCompleteInput,
        promotionsComplete,
        dto.ack,
      ),
    },
    me: {
      getHistory: bind(
        "me.getHistory",
        meGetHistoryInput,
        meGetHistory,
        dto.list(dto.activity),
      ),
      getCardVisibility: bind(
        "me.getCardVisibility",
        meGetCardVisibilityInput,
        meGetCardVisibility,
        z.strictObject({ fields: visibility }),
      ),
      updateCardVisibility: bind(
        "me.updateCardVisibility",
        meUpdateCardVisibilityInput,
        meUpdateCardVisibility,
        dto.ack,
      ),
      getMedical: bind(
        "me.getMedical",
        meGetMedicalInput,
        meGetMedical,
        dto.medical,
      ),
      updateMedical: bind(
        "me.updateMedical",
        meUpdateMedicalInput,
        meUpdateMedical,
        dto.ack,
      ),
      getExaminations: bind(
        "me.getExaminations",
        meGetExaminationsInput,
        meGetExaminations,
        dto.list(dto.myExam),
      ),

      getStudents: bind(
        "me.getStudents",
        meGetStudentsInput,
        meGetStudents,
        dto.list(dto.familyStudent),
      ),
      getAttendance: bind(
        "me.getAttendance",
        meGetAttendanceInput,
        meGetAttendance,
        dto.list(dto.attendance),
      ),
      getProgress: bind(
        "me.getProgress",
        meGetProgressInput,
        meGetProgress,
        dto.list(dto.progress),
      ),
      getPromotions: bind(
        "me.getPromotions",
        meGetPromotionsInput,
        meGetPromotions,
        dto.list(dto.myPromotion),
      ),
      getSchedule: bind(
        "me.getSchedule",
        meGetScheduleInput,
        meGetSchedule,
        dto.list(dto.namedSession.extend({ absenceStatus: dto.absenceStatus })),
      ),
      getPortalContext: bind(
        "me.getPortalContext",
        meGetPortalContextInput,
        meGetPortalContext,
        dto.portalContext,
      ),
      getProfile: bind(
        "me.getProfile",
        meGetProfileInput,
        meGetProfile,
        dto.profile,
      ),
      getPermissions: bind(
        "me.getPermissions",
        meGetPermissionsInput,
        meGetPermissions,
        dto.permissions,
      ),
    },
    accounts: {
      resendInvitation: bind(
        "accounts.resendInvitation",
        accountsResendInvitationInput,
        accountsResendInvitation,
        dto.created,
      ),

      listInvitations: bind(
        "accounts.listInvitations",
        accountsListInvitationsInput,
        accountsListInvitations,
        dto.list(dto.invitation),
      ),

      invite: bind(
        "accounts.invite",
        accountsInviteInput,
        accountsInvite,
        dto.created,
      ),
      revokeInvitation: bind(
        "accounts.revokeInvitation",
        accountsRevokeInvitationInput,
        accountsRevokeInvitation,
        dto.ack,
      ),
      list: bind(
        "accounts.list",
        accountsListInput,
        accountsList,
        dto.list(dto.account),
      ),
      suspend: bind(
        "accounts.suspend",
        accountsSuspendInput,
        accountsSuspend,
        dto.ack,
      ),
      restore: bind(
        "accounts.restore",
        accountsRestoreInput,
        accountsRestore,
        dto.ack,
      ),
      revokeSessions: bind(
        "accounts.revokeSessions",
        accountsRevokeSessionsInput,
        accountsRevokeSessions,
        dto.ack,
      ),
      get: bind("accounts.get", accountsGetInput, accountsGet, dto.account),
      revokeRole: bind(
        "accounts.revokeRole",
        accountsRevokeRoleInput,
        accountsRevokeRole,
        dto.ack,
      ),
      grantPermission: bind(
        "accounts.grantPermission",
        accountsGrantPermissionInput,
        accountsGrantPermission,
        dto.ack,
      ),
      revokePermission: bind(
        "accounts.revokePermission",
        accountsRevokePermissionInput,
        accountsRevokePermission,
        dto.ack,
      ),
    },
  };
}

// Type-only client contract. Browser code must never import the router value.
export type SchoolRouter = ReturnType<typeof createRouter>;
export type SchoolClient = import("@orpc/server").RouterClient<SchoolRouter>;
