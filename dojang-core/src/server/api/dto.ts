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
    currentRank: publicId,
    revision: num,
  }),
  details = summary.extend({
    birthDate: text,
    height: nullableNumber,
    weight: nullableNumber,
    email: optionalText,
    phone: optionalText,
    address: optionalText,
  });
export const card = studentName.extend({ barcode: text, qr: text });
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
  emergency = z.object({ allergies: optionalText, instructions: optionalText }),
  medical = emergency.extend({ conditions: optionalText });
export const session = created.extend({
    revision: num,
    startTime: num,
    endTime: num,
    state: text,
  }),
  lesson = session.extend({
    coachId: student,
    scheduleId: publicId.nullable(),
    reason: optionalText,
  });
const dates = { startsOn: text, endsOn: optionalText },
  timing = z.object({
    ...dates,
    weekday: num,
    startMinute: num,
    durationMinutes: num,
    timezone: text,
    archivedAt: nullableNumber,
  });
export const schedule = timing.extend({
    id: publicId,
    coachId: student,
    groupId: publicId,
  }),
  enrollment = person.extend({
    groupId: publicId,
    createdAt: num,
    removedAt: nullableNumber,
  });
export const roster = studentName.extend({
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
  classQr = z.object({ token: text, url: text, expiresAt: num }),
  mark = person.extend({
    status: text,
    result: z.enum(["recorded", "already_recorded"]),
  }),
  bulk = z.object({ count: num }),
  attendance = z.object({ classId: publicId, startTime: num, status: text });
const links = {
  prevRankId: publicId.nullable(),
  nextRankId: publicId.nullable(),
};
export const rank = group.extend({
    ...links,
    revision: num,
    archivedAt: nullableNumber,
  }),
  requirement = group.extend({
    revision: num,
    archivedAt: nullableNumber,
    rankId: publicId,
    levelNeeded: num,
    isTimeRequired: flag,
    unit: text,
  }),
  evaluation = z.object({ level: num }),
  progress = evaluation.extend({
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
  from: publicId,
  to: publicId,
  eligible: flag,
  minimumCycles: num,
  cyclesReached: num,
  cyclesRemaining: num,
  nextCycleDate: optionalText,
  requirements: z.array(
    group.extend({
      levelNeeded: num,
      unit: text,
      level: num,
      value: num,
      met: flag,
    }),
  ),
});
const promotionBase = created.extend({
  examId: publicId.nullable(),
  finalScore: z.number().nullable(),
  fromRank: publicId,
  toRank: publicId,
  success: flag,
  recordedAt: num,
});
export const promotion = promotionBase.extend({
    observations: optionalText,
    coachId: student,
    studentId: student,
    correction: optionalText,
  }),
  myPromotion = promotionBase.extend({ corrected: flag });
export const tournament = group.extend({
  revision: num,
  archivedAt: nullableNumber,
  location: optionalText,
  date: text,
});
const result = created.extend({
  tournamentId: publicId,
  category: text,
  place: nullableNumber,
});
export const competition = result.extend({
    studentId: student,
    observations: optionalText,
  }),
  myCompetition = result.extend({ name: text, date: text });
const terms = z.object({
  ...dates,
  plan: text,
  monthlyFeeMinor: num,
  currency: text,
  paused: flag,
});
export const membership = terms.extend({
    revision: num,
    id: publicId,
    studentId: student,
  }),
  term = z.object({
    membershipId: publicId,
    period: text,
    monthlyFeeMinor: num,
    actor: text,
  });
export const generated = created.extend({ amountMinor: num }).nullable(),
  fee = created.extend({
    source: text,
    overdue: flag,
    membershipId: publicId,
    period: text,
    dueOn: text,
    amountMinor: num,
    outstanding: num,
  }),
  outstanding = fee.extend({ studentId: student, currency: text }),
  statement = fee.extend({ currency: text }),
  balance = z.object({ currency: text, outstanding: num }),
  billing = balance.extend({ fees: num });
export const posted = z.object({ paymentId: publicId, receiptId: publicId }),
  recorded = z.object({ recorded: z.literal(true) });
const transaction = created.extend({
  amountMinor: num,
  method: text,
  reference: optionalText,
  recordedAt: num,
});
export const payment = transaction.extend({ feeId: publicId }),
  paymentRow = transaction.extend({ period: text }),
  receiptRow = created.extend({
    amountMinor: num,
    recordedAt: num,
    reversed: num,
  }),
  receipt = person.extend({
    source: text.optional(),
    school: text,
    prefix: text,
    number: text,
    student: text,
    currency: text,
    precision: num,
    period: text,
    amount: num,
    balance: num,
    method: text,
    time: num,
  });
export const event = z.object({
  actorId: optionalText,
  action: text,
  operationId: optionalText,
  requestId: optionalText,
  subject: optionalText,
  reason: optionalText,
  recordedAt: num,
});
export const version = created.extend({
  kind: text,
  subject: publicId,
  snapshot: z.union([
    z.object({ name: text, ...links, archivedAt: nullableNumber }),
    requirement
      .omit({ id: true, isTimeRequired: true, revision: true })
      .extend({ archivedAt: nullableNumber }),
    terms,
    timing,
  ]),
  actor: optionalText,
  recordedAt: num,
});

export const rosterEvent = list(roster).extend({
  revision: z.number().int(),
  state: z.string(),
  windowOpen: z.boolean(),
});

export const groupRecord = group.extend({
  revision: num,
  archivedAt: nullableNumber,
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
  memberships: z.array(membership),
});
export const assignments = z.object({
  classId: publicId,
  groups: z.array(group),
  instructors: z.array(studentName.extend({ primary: flag })),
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
  absent: num,
  excused: num,
  attendancePercent: z.number().nullable(),
});
export const dashboard = z.object({
  period: text,
  activeStudents: num,
  upcomingClasses: num,
  balances: z.array(balance.extend({ overdueMinor: num, revenueMinor: num })),
});
export const ledger = z.object({
  kind: z.enum(["payment", "reversal", "adjustment"]),
  feeId: publicId,
  paymentId: publicId.nullable(),
  receiptId: publicId.nullable(),
  period: text,
  currency: text,
  amountMinor: num,
  reason: optionalText,
  method: optionalText,
  actor: optionalText,
  recordedAt: num,
});
export const jobs = z.object({
  kind: text,
  pending: num,
  exhausted: num,
  oldestPendingAt: nullableNumber,
});
export const imported = z.object({ studentIds: z.array(student) });
export const billingBatch = z.object({ generated: num, skipped: num });

const examBase = group.extend({
  date: z.iso.date(),
  seriesId: publicId.nullable(),
  cycle: nullableNumber,
  state: z.enum(["scheduled", "completed", "cancelled"]),
});
const examOptions = { revision: num, feeMinor: num, rubric: rubric.nullable() };
export const exam = examBase.extend(examOptions),
  examSeries = group.extend({
    ...examOptions,
    firstDate: z.iso.date(),
    intervalMonths: num,
    endDate: z.iso.date().nullable(),
  }),
  examRule = z.object({
    fromRank: publicId,
    toRank: publicId,
    minimumCycles: num,
    revision: num,
  }),
  examRegistration = z.object({ feeId: publicId.nullable() }),
  examDetail = exam.extend({
    examiners: z.array(
      z.object({ coachId: student, firstName: text, lastName: text }),
    ),
  }),
  examScore = z.object({ score: z.number() }),
  examGrade = examScore.extend({
    coachId: student,
    scores: z.array(num),
    recordedAt: num,
  });
const examResult = {
  fromRank: publicId,
  toRank: publicId,
  success: flag.nullable(),
  corrected: flag,
  promotionId: publicId.nullable(),
  finalScore: z.number().nullable(),
};
export const myExam = examBase.extend(examResult),
  examCandidate = studentName.extend({
    ...examResult,
    feeId: publicId.nullable(),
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
