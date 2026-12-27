import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { SchoolClient } from "../server/router";
import { api, medicalRecord, type FamilyStudent } from "./client";
import { tabs, extra, type Destination, type Role } from "../lib/navigation";

type Options = {
  cache: QueryClient;
  rpc: SchoolClient;
  role: Role;
  today: string;
  can: (operation: string) => boolean;
  destination: Destination;
  student?: FamilyStudent;
};

// Only warm first pages. Existing queries own pagination, invalidation and refresh.
export async function preparePage({
  cache,
  rpc,
  role,
  today,
  can,
  destination,
  student,
}: Options) {
  const { id, day } = destination;
  const page = destination.page ?? tabs[role][0]!;
  if (
    !tabs[role].includes(page) &&
    !extra[role].includes(page) &&
    !(role === "admin" && page === "expediente")
  )
    return;
  const reads: Promise<unknown>[] = [];
  function read(key: QueryKey, load: () => Promise<unknown>) {
    if (cache.getQueryData(key) !== undefined) return;
    reads.push(
      cache.prefetchQuery({ queryKey: key, queryFn: load, retry: false }),
    );
  }
  function list(key: QueryKey, load: () => Promise<unknown>) {
    read(key, async () => ({ pages: [await load()], pageParams: [undefined] }));
  }
  function balance(studentId: string) {
    const input = { studentId };
    if (can("billing.getStudentBalance"))
      read(api.billing.getStudentBalance.queryKey({ input }), () =>
        rpc.billing.getStudentBalance(input),
      );
  }
  function statement(studentId: string) {
    if (can("billing.getStatement"))
      list(["statement", studentId], () =>
        rpc.billing.getStatement({ studentId, sort: "desc" }),
      );
  }
  if (role === "guardian" || role === "student") {
    if (!student || !(role === "guardian" ? student.dependent : student.self))
      return;
    const { studentId } = student;
    const input = { studentId };
    const money =
      can("billing.getStudentBalance") &&
      (role === "guardian" || student.adult);
    if (page === "hoy" && money) balance(studentId);
    if ((page === "hoy" || page === "horario") && can("me.getSchedule"))
      list(["schedule", studentId, today], () =>
        rpc.me.getSchedule({ studentId, startDate: today }),
      );
    if (page === "carne" && can("identification.getStudentCard"))
      read(api.identification.getStudentCard.queryKey({ input }), () =>
        rpc.identification.getStudentCard(input),
      );
    if (page === "pagos" && money) statement(studentId);
    if (page === "asistencia" && can("me.getAttendance"))
      list(["att", studentId], () =>
        rpc.me.getAttendance({ studentId, sort: "desc" }),
      );
    if (page === "progreso" && can("me.getProgress"))
      list(["progress", studentId], () => rpc.me.getProgress(input));
    if (page === "exam" && can("me.getExaminations"))
      list(["exam", studentId], () =>
        rpc.me.getExaminations({ studentId, sort: "desc" }),
      );
    if (page === "insignias" && can("milestones.listBadges"))
      list(["badges", studentId], () =>
        rpc.milestones.listBadges({ studentId, sort: "desc" }),
      );
  } else
    switch (page) {
      case "alumnos":
      case "expediente": {
        if (page === "alumnos" && can("students.list"))
          list(["directory", "", true, false], () =>
            rpc.students.list({ sort: "asc", sortBy: "name", archived: false }),
          );
        if (
          id === "nuevo" &&
          page === "alumnos" &&
          can("students.create") &&
          can("ranks.list")
        ) {
          const input = { limit: 100 };
          read(api.ranks.list.queryKey({ input }), () => rpc.ranks.list(input));
        } else if (id && can("students.get")) {
          const input = { studentId: id };
          if (can("students.getProfile"))
            read(api.students.getProfile.queryKey({ input }), () =>
              rpc.students.getProfile(input),
            );
          else
            read(api.students.get.queryKey({ input }), () =>
              rpc.students.get(input),
            );
          if (
            page === "expediente" &&
            can("medical.get") &&
            can("students.getProfile")
          )
            read(["medical-record", input.studentId], () =>
              medicalRecord(rpc, input),
            );
          balance(id);
        }
        break;
      }
      case "clases":
      case "escanear": {
        const coach = role === "coach";
        if (
          !can(coach ? "me.getClasses" : "classes.list") ||
          (page === "escanear" && !can("attendance.scanStudentId"))
        )
          break;
        const input =
          page === "escanear"
            ? { state: "active" as const, limit: 100 }
            : { startDate: day ?? today, endDate: day ?? today, limit: 100 };
        const key = ["classes", role, input];
        list(key, () => (coach ? rpc.me.getClasses : rpc.classes.list)(input));
        if ((id || page === "escanear") && can("attendance.getRoster")) {
          await Promise.all(reads);
          const lessons =
            cache
              .getQueryData<{
                pages: Awaited<ReturnType<typeof rpc.classes.list>>[];
              }>(key)
              ?.pages.flatMap((p) => p.items) ?? [];
          const lesson = id
            ? lessons.find((l) => l.id === id)
            : lessons.length === 1
              ? lessons[0]
              : undefined;
          if (lesson && ["active", "completed"].includes(lesson.state)) {
            const input = { classId: lesson.id };
            read(api.attendance.getRoster.queryKey({ input }), () =>
              rpc.attendance.getRoster(input),
            );
          }
        }
        break;
      }
      case "cobros":
        if (!can("fees.getOutstanding")) break;
        if (!id)
          list(["debts", false], () =>
            rpc.fees.getOutstanding({ overdueOnly: false }),
          );
        else {
          const input = { studentId: id };
          if (can("students.get"))
            read(api.students.get.queryKey({ input }), () =>
              rpc.students.get(input),
            );
          statement(id);
        }
        break;
      case "exam":
        if (!can("examinations.list")) break;
        if (!id) list(["exams"], () => rpc.examinations.list({ sort: "desc" }));
        else if (can("examinations.get")) {
          const input = { examId: id };
          read(api.examinations.get.queryKey({ input }), () =>
            rpc.examinations.get(input),
          );
          if (can("examinations.getRoster"))
            list(["candidates", id], () => rpc.examinations.getRoster(input));
        }
        break;
      case "grupos":
        if (can("groups.list"))
          list(["groups"], () => rpc.groups.list({ limit: 100 }));
        break;
      case "instructores":
        if (can("instructors.list"))
          list(["coaches"], () => rpc.instructors.list({ limit: 100 }));
        break;
      case "grados":
        if (can("ranks.list"))
          list(["ranks"], () => rpc.ranks.list({ limit: 100 }));
        break;
      case "familia":
        if (can("contacts.list"))
          list(["contacts"], () => rpc.contacts.list({ sortBy: "name" }));
        break;
      case "turnos":
        if (can("schedules.list"))
          list(["schedules"], () => rpc.schedules.list({}));
        break;
      case "insignias":
        if (can("milestones.list"))
          list(["milestones"], () => rpc.milestones.list({}));
        break;
      case "cuentas":
        if (can("accounts.list")) {
          list(["users"], () => rpc.accounts.list({}));
          if (can("accounts.listInvitations"))
            list(["invites"], () => rpc.accounts.listInvitations({}));
        }
        break;
      case "ajustes":
        if (can("settings.get"))
          read(api.settings.get.queryKey({ input: {} }), () =>
            rpc.settings.get({}),
          );
        break;
      case "informes": {
        const startDate = today.slice(0, 8) + "01";
        if (can("reports.attendance"))
          list(["report", startDate, today], () =>
            rpc.reports.attendance({ startDate, endDate: today }),
          );
        break;
      }
      // Más and the membership lookup form need no initial database reads.
    }
  await Promise.all(reads);
}
