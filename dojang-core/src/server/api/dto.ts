import { bloodType } from "../../lib/blood-type";
import { rankCode } from "../../ranks";
import { metric, windowUnit } from "../services/milestone";
import { rubric } from "../services/exam";
import { z, schoolInput, student } from "../services/core";
import { publicId } from "../services/identity";
const text = z.string(),
  num = z.number().int(),
  flag = z.boolean(),
  optionalText = text.nullable(),
  nullableNumber = num.nullable();
export const ack = z.object({ ok: z.literal(true) }),
  created = z.object({ id: publicId }),
  revision = z.object({ revision: num });
export function list<T extends z.ZodType>(row: T) {
  return z.object({ items: z.array(row), nextCursor: text.nullable() });
}
export const settings = schoolInput;
export const portalContext = schoolInput.pick({
  name: true,
  timezone: true,
  locale: true,
  correctionHours: true,
});
export const profile = z.object({
    id: text,
    name: text,
    email: text,
    role: optionalText,
  }),
  account = profile.extend({ banned: flag.nullable() }),
  permissions = z.object({
    roles: z.array(text),
    grants: z.array(text),
    operations: z.array(text),
  });
export const group = created.extend({ name: text }),
  person = z.object({ studentId: student }),
  studentName = person.extend({ firstName: text, lastName: text }),
  summary = studentName.extend({
    archivedAt: nullableNumber.optional(),
    currentRank: rankCode,
    revision: num,
  }),
  details = summary.extend({
    birthDate: text,
    height: z.number().nullable(),
    weight: z.number().nullable(),
    email: optionalText,
    phone: optionalText,
    address: optionalText,
  });
export const directoryStudent = summary.extend({
  photoUrl: optionalText.optional(),
  rankName: optionalText,
  groupNames: optionalText,
});
export const familyStudent = studentName.extend({
  rankName: text,
  self: flag,
  dependent: flag,
  adult: flag,
});
export const card = studentName.extend({
  barcode: text,
  qr: text,
  url: z.url(),
  rankName: text,
});
export const contact = group.extend({
    revision: num,
    phone: optionalText,
    email: optionalText,
    address: optionalText,
    archivedAt: nullableNumber,
  }),
  guardian = person.extend({
    relationship: text,
    guardian: flag,
    emergency: flag,
  }),
  medical = z.object({
    bloodType: bloodType.nullable(),
    emergencyName: optionalText,
    emergencyRelationship: optionalText,
    emergencyPhone: optionalText,
    allergies: optionalText,
    instructions: optionalText,
    conditions: optionalText,
  }),
  emergency = medical.pick({ allergies: true, instructions: true }).extend({
    contactName: optionalText,
    phone: optionalText,
    relationship: optionalText,
  });
export const session = created.extend({
    revision: num,
    startTime: num,
    endTime: num,
    state: text,
  }),
  lesson = session.extend({
    scheduleId: publicId.nullable(),
    reason: optionalText,
  });
export const activity = z.object({
  kind: z.enum([
    "class",
    "request",
    "badge",
    "promotion",
    "exam",
    "registration",
    "group",
    "progress",
  ]),
  eventKey: publicId,
  occurredAt: num,
  status: text,
  title: text,
  reason: optionalText,
  classTime: nullableNumber,
});
export const absenceStatus = z
  .enum(["pending", "excused", "absent"])
  .nullable();
export const absence = studentName.extend({
  decision: absenceStatus,
  groupNames: optionalText,
  classId: publicId,
  startTime: num,
  reason: text,
});
export const namedSession = session.extend({
  groupNames: optionalText,
});
const dates = { startsOn: text, endsOn: optionalText },
  timing = z.object({
    ...dates,
    weekday: num,
    weekdays: z.array(num.min(1).max(7)).min(1).max(7),
    startMinute: num,
    durationMinutes: num,
    timezone: text,
    archivedAt: nullableNumber,
  });
export const schedule = timing.extend({
    name: optionalText,
    groupName: optionalText.optional(),
    id: publicId,
    groupId: publicId,
  }),
  enrollment = person.extend({
    groupId: publicId,
    createdAt: num,
    removedAt: nullableNumber,
  });
export const roster = studentName.extend({
    pendingAbsence: num.optional(),
    nextRankId: rankCode.nullable(),
    alternateRankId: rankCode.nullable(),
    status: optionalText,
    method: optionalText,
    revision: nullableNumber,
  }),
  attendanceSummary = z.object({ status: text, total: num }),
  change = person.extend({
    previous: text,
    current: text,
    actor: text,
    reason: text,
    recordedAt: num,
  }),
  mark = person.extend({
    status: text,
    result: z.enum(["recorded", "already_recorded"]),
  }),
  bulk = z.object({ count: num }),
  attendance = z.object({ classId: publicId, startTime: num, status: text });
const links = {
  prevRankId: rankCode.nullable(),
  nextRankId: rankCode.nullable(),
};
export const rank = group.extend({
    id: rankCode,
    ...links,
    revision: num,
    archivedAt: nullableNumber,
  }),
  requirement = group.extend({
    revision: num,
    archivedAt: nullableNumber,
    rankId: rankCode,
    levelNeeded: num,
    isTimeRequired: flag,
    unit: text,
  }),
  evaluation = z.object({ level: num }),
  progress = z.object({
    level: nullableNumber,
    belts: text,
    requirementId: publicId,
    name: text,
    levelNeeded: num,
    unit: text,
  }),
  progressHistory = person.extend({
    requirementId: publicId,
    level: num,
    actor: text,
    recordedAt: num,
  });
export const eligibility = z.object({
  from: rankCode,
  to: rankCode,
  eligible: flag,
  minimumCycles: num,
  readyOn: text,
  cycleStart: text,
  asOf: text,
  attendancePercent: nullableNumber,
  attended: num,
  total: num,
  cyclesReached: num,
  cyclesRemaining: num,
  nextCycleDate: optionalText,
  nextExamDate: optionalText,
  requirements: z.array(
    group.extend({
      levelNeeded: num,
      unit: text,
      level: num,
      value: num,
      met: flag,
      evaluated: flag,
    }),
  ),
});
const promotionBase = created.extend({
  examId: publicId.nullable(),
  finalScore: z.number().nullable(),
  fromRank: rankCode,
  toRank: rankCode,
  success: flag,
  recordedAt: num,
});
export const promotion = promotionBase.extend({
    observations: optionalText,
    studentId: student,
    correction: optionalText,
  }),
  myPromotion = promotionBase.extend({ corrected: flag });
export const rosterEvent = list(roster).extend({
  revision: z.number().int(),
  state: z.string(),
});

export const groupRecord = group.extend({
  revision: num,
  archivedAt: nullableNumber,
});
export const groupSummary = groupRecord.extend({
  studentCount: nullableNumber,
  slots: z
    .array(z.object({ days: z.array(num), minute: num, duration: num }))
    .nullable(),
});
export const guardianContact = group.extend({
  phone: optionalText,
  email: optionalText,
  relationship: text,
  guardian: flag,
  emergency: flag,
  userId: optionalText,
});
export const studentProfile = details.extend({
  rankName: text,
  groups: z.array(group),
  guardians: z.array(guardianContact),
});
export const invitation = created.extend({
  email: text,
  role: text,
  state: z.enum(["pending", "accepted", "expired", "revoked"]),
  expires: num,
  studentId: student.nullable(),
  contactId: publicId.nullable(),
});
export const attendanceReport = studentName.extend({
  total: num,
  present: num,
  late: num,
  absent: num,
  excused: num,
  attendancePercent: z.number().nullable(),
});
export const dashboard = z.object({
  upcomingClasses: num,
  activeStudents: num,
});
export const imported = z.object({ studentIds: z.array(student) });

const examBase = group.extend({
  date: z.iso.date(),
  seriesId: publicId.nullable(),
  cycle: nullableNumber,
  state: z.enum(["scheduled", "completed", "cancelled"]),
});
const examOptions = { revision: num, rubric: rubric.nullable() };
export const exam = examBase.extend(examOptions),
  examSeries = group.extend({
    ...examOptions,
    firstDate: z.iso.date(),
    intervalMonths: num,
    endDate: z.iso.date().nullable(),
  }),
  examRule = z.object({
    fromRank: rankCode,
    toRank: rankCode,
    minimumCycles: num,
    revision: num,
  }),
  examDetail = exam,
  examScore = z.object({ score: z.number() }),
  examGrade = examScore.extend({
    scores: z.array(num),
    recordedAt: num,
  });
const examResult = {
  fromRank: rankCode,
  toRank: rankCode,
  success: flag.nullable(),
  corrected: flag,
  promotionId: publicId.nullable(),
  finalScore: z.number().nullable(),
};
export const myExam = examBase.extend(examResult),
  examCandidate = studentName.extend({
    ...examResult,
    gradeCount: num,
  });

export const milestone = group.extend({
    metric,
    target: num,
    requirementId: publicId.nullable(),
    window: windowUnit,
    length: num,
    startsOn: text,
    repeatable: flag,
    archivedAt: nullableNumber,
  }),
  milestoneProgress = z.object({
    periodStart: text,
    periodEnd: text,
    fullPeriod: flag,
    closed: flag,
    value: num,
    target: num,
    remaining: num,
    met: flag,
    badgeId: publicId.nullable(),
  }),
  badgeCount = z.object({ count: num }),
  badge = group.extend({
    milestoneId: publicId,
    metric,
    value: num,
    target: num,
    periodStart: text,
    periodEnd: text,
    recordedAt: num,
  });
