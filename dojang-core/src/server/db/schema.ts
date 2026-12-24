import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  primaryKey,
  index,
  check,
  foreignKey,
  sqliteTableCreator,
  sqliteView,
  unique,
  uniqueIndex,
  text,
  integer,
} from "drizzle-orm/sqlite-core";

export const createTable = sqliteTableCreator((name) => `dojang-core_${name}`);
const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });
const now = sql`(unixepoch() * 1000)`;
export const user = createTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").default(now).notNull(),
  updatedAt: timestamp("updated_at")
    .default(now)
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
});

export const session = createTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").default(now).notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
});

export const account = createTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").default(now).notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const verification = createTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(now).notNull(),
  updatedAt: timestamp("updated_at")
    .default(now)
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

const id = () => integer().primaryKey({ autoIncrement: true });
const archived = () => timestamp("archived_at");
const recorded = () => timestamp("recorded_at").default(now).notNull();

export const ranks = createTable(
  "ranks",
  (d) => ({
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    archivedAt: archived(),
    name: d.text({ length: 250 }).notNull().unique(),
    prevRankId: integer("prevRankId").references(
      (): AnySQLiteColumn => ranks.id,
      { onDelete: "restrict" },
    ),
    nextRankId: integer("nextRankId").references(
      (): AnySQLiteColumn => ranks.id,
      { onDelete: "restrict" },
    ),
  }),
  (t) => [uniqueIndex("ranks_public").on(t.publicId)],
);

export const rankRequirement = createTable(
  "rankRequirement",
  (d) => ({
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    archivedAt: archived(),
    rankId: d.integer().notNull(),
    name: d.text({ length: 250 }).notNull(),
    levelNeeded: d.integer().notNull(),
    unit: text("unit").notNull().default("level"),
    isTimeRequired: d.integer({ mode: "boolean" }).default(false),
  }),
  (t) => [
    uniqueIndex("rankRequirement_public").on(t.publicId),
    foreignKey({
      name: "requirement_rank",
      columns: [t.rankId],
      foreignColumns: [ranks.id],
    }).onDelete("restrict"),
    check("required_level_positive", sql`${t.levelNeeded} >= 0`),
  ],
);

export const persons = createTable(
  "persons",
  (d) => ({
    id: id(),
    publicId: text("public_id"),
    revision: integer("revision").notNull().default(1),
    archivedAt: archived(),
    firstName: d.text({ length: 200 }).notNull(),
    lastName: d.text({ length: 200 }).notNull(),
    height: integer("height"), // centimetres
    weight: integer("weight"), // kilograms
    currentRank: d.integer().notNull(),
    createdAt: timestamp("created_at").default(now).notNull(),
    userId: d
      .text("user_id")
      .references(() => user.id, { onDelete: "set null" }),
    isCoach: d.integer({ mode: "boolean" }).notNull().default(false),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    photoKey: text("photo_key"),
    birthDate: d.text("birthDate").notNull(),
  }),
  (t) => [
    uniqueIndex("one_self_profile")
      .on(t.userId)
      .where(sql`${t.userId} IS NOT NULL`),
    uniqueIndex("persons_public").on(t.publicId),
    foreignKey({
      name: "person_rank",
      columns: [t.currentRank],
      foreignColumns: [ranks.id],
    }).onDelete("restrict"),
    check("positive_measurements", sql`${t.height} > 0 AND ${t.weight} > 0`),
  ],
);

export const groups = createTable(
  "groups",
  (d) => ({
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    archivedAt: archived(),
    name: d.text({ length: 200 }).notNull(),
  }),
  (t) => [uniqueIndex("groups_public").on(t.publicId)],
);

export const personGroup = createTable(
  "personGroup",
  (d) => ({
    id: id(),
    personId: d.integer().notNull(),
    groupId: d.integer().notNull(),
    createdAt: timestamp("created_at").default(now).notNull(),
    removedAt: timestamp("removed_at"),
  }),
  (t) => [
    index("personGroup_lookup").on(t.personId, t.removedAt),
    foreignKey({
      name: "enrollment_person",
      columns: [t.personId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "enrollment_group",
      columns: [t.groupId],
      foreignColumns: [groups.id],
    }).onDelete("restrict"),
    uniqueIndex("one_active_enrollment")
      .on(t.groupId, t.personId)
      .where(sql`${t.removedAt} is null`),
    check("enrollment_dates", sql`${t.removedAt} >= ${t.createdAt}`),
  ],
);

export const classSession = createTable(
  "classSession",
  (d) => ({
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    state: text("state").notNull().default("scheduled"),
    windowId: text("window_id"),
    reason: text("reason"),
    archivedAt: archived(),
    scheduleId: integer("schedule_id").references(() => schedules.id),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
    coachId: d.integer("coach_id").notNull(),
  }),
  (t) => [
    check(
      "class_state",
      sql`${t.state} IN ('scheduled','active','completed','cancelled')`,
    ),
    index("classSession_lookup").on(t.coachId, t.startTime),
    uniqueIndex("schedule_occurrence")
      .on(t.scheduleId, t.startTime)
      .where(sql`${t.scheduleId} IS NOT NULL`),
    uniqueIndex("classSession_public").on(t.publicId),
    foreignKey({
      name: "class_coach",
      columns: [t.coachId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    check("class_dates", sql`${t.endTime} > ${t.startTime}`),
  ],
);

export const classSessionGroup = createTable(
  "classSessionGroup",
  (d) => ({
    id: id(),
    sessionId: d.integer("session_id").notNull(),
    groupId: d.integer("group_id").notNull(),
  }),
  (t) => [
    foreignKey({
      name: "class_group_session",
      columns: [t.sessionId],
      foreignColumns: [classSession.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "class_group_group",
      columns: [t.groupId],
      foreignColumns: [groups.id],
    }).onDelete("restrict"),
    unique("one_class_group").on(t.sessionId, t.groupId),
  ],
);

export const attendance = createTable(
  "attendance",
  (d) => ({
    id: id(),
    method: text("method").notNull().default("manual"),
    recordedBy: text("recorded_by"),
    revision: integer("revision").notNull().default(1),
    sessionId: d.integer("session_id").notNull(),
    personId: d.integer("person_id").notNull(),
    status: text("status", {
      enum: ["present", "absent", "excused"],
    }).notNull(),
    description: d.text(),
    recordedAt: recorded(),
  }),
  (t) => [
    index("attendance_lookup").on(t.personId, t.sessionId),
    foreignKey({
      name: "attendance_session",
      columns: [t.sessionId],
      foreignColumns: [classSession.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "attendance_person",
      columns: [t.personId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    check(
      "attendance_status",
      sql`${t.status} IN ('present','absent','excused')`,
    ),
    unique("one_attendance").on(t.sessionId, t.personId),
  ],
);

export const rankRequirementPerson = createTable(
  "rankRequirementPerson",
  (d) => ({
    id: id(),
    requirementId: d.integer("requirement_id").notNull(),
    personId: d.integer("person_id").notNull(),
    level: d.integer().notNull(),
  }),
  (t) => [
    foreignKey({
      name: "progress_requirement",
      columns: [t.requirementId],
      foreignColumns: [rankRequirement.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "progress_person",
      columns: [t.personId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    unique("one_progress").on(t.personId, t.requirementId),
    check("progress_level", sql`${t.level} >= 0`),
  ],
);

export const rankPromotion = createTable(
  "rankPromotion",
  (d) => ({
    id: id(),
    publicId: text("public_id"),
    recordedAt: recorded(),
    fromRank: d.integer().notNull(),
    toRank: d.integer().notNull(),
    success: d.integer({ mode: "boolean" }),
    observations: d.text(),
    coachId: d.integer().notNull(),
    studentId: d.integer().notNull(),
  }),
  (t) => [
    uniqueIndex("rankPromotion_public").on(t.publicId),
    foreignKey({
      name: "promotion_from",
      columns: [t.fromRank],
      foreignColumns: [ranks.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "promotion_to",
      columns: [t.toRank],
      foreignColumns: [ranks.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "promotion_coach",
      columns: [t.coachId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "promotion_student",
      columns: [t.studentId],
      foreignColumns: [persons.id],
    }).onDelete("restrict"),
    check("different_ranks", sql`${t.fromRank} <> ${t.toRank}`),
    check("different_people", sql`${t.coachId} <> ${t.studentId}`),
  ],
);

export const auditEvents = createTable(
  "audit_event",
  (d) => ({
    id: id(),
    operationId: text("operation_id"),
    requestId: text("request_id"),
    subject: text("subject"),
    reason: text("reason"),
    recordedAt: recorded(),
    actorId: d.text("actor_id").notNull(),
    action: d.text().notNull(),
    recordId: d.integer("record_id").notNull(),
  }),
  (t) => [index("audit_event_lookup").on(t.subject, t.id)],
);

const personRef = () =>
  integer("person_id")
    .notNull()
    .references(() => persons.id);
const coachRef = () =>
  integer("coach_id")
    .notNull()
    .references(() => persons.id);
const groupRef = () =>
  integer("group_id")
    .notNull()
    .references(() => groups.id);
const money = () => integer("amount_minor").notNull();

export const contacts = createTable(
  "contacts",
  {
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address"),
    archivedAt: archived(),
  },
  (t) => [uniqueIndex("contacts_public").on(t.publicId)],
);
export const personContacts = createTable(
  "personContact",
  {
    id: id(),
    personId: personRef(),
    contactId: integer("contact_id")
      .notNull()
      .references(() => contacts.id),
    relationship: text("relationship").notNull(),
    guardian: boolean("guardian").notNull().default(false),
    emergency: boolean("emergency").notNull().default(false),
  },
  (t) => [unique().on(t.personId, t.contactId)],
);
export const medical = createTable("medical", {
  personId: personRef().primaryKey(),
  allergies: text("allergies"),
  conditions: text("conditions"),
  instructions: text("instructions"),
});
export const schedules = createTable(
  "schedule",
  {
    id: id(),
    publicId: text("public_id"),
    coachId: coachRef(),
    groupId: groupRef(),
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    duration: integer("duration_minutes").notNull(),
    timezone: text("timezone").notNull(),
    startsOn: text("starts_on").notNull(),
    endsOn: text("ends_on"),
    archivedAt: archived(),
  },
  (t) => [
    uniqueIndex("schedule_public").on(t.publicId),
    check(
      "weekly_slot",
      sql`${t.weekday} BETWEEN 1 AND 7 AND ${t.startMinute} BETWEEN 0 AND 1439 AND ${t.duration} > 0 AND ${t.endsOn} >= ${t.startsOn}`,
    ),
  ],
);
export const assistants = createTable(
  "classInstructor",
  {
    id: id(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => classSession.id),
    coachId: coachRef(),
  },
  (t) => [unique().on(t.sessionId, t.coachId)],
);
export const memberships = createTable(
  "membership",
  {
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    paused: integer("paused").default(0),
    personId: personRef(),
    plan: text("plan").notNull(),
    monthlyFee: integer("monthly_fee_minor").notNull(),
    currency: text("currency").notNull(),
    startsOn: text("starts_on").notNull(),
    endsOn: text("ends_on"),
  },
  (t) => [
    index("membership_lookup").on(t.personId),
    uniqueIndex("membership_public").on(t.publicId),
    check(
      "membership_terms",
      sql`${t.monthlyFee} >= 0 AND ${t.currency} GLOB '[A-Z][A-Z][A-Z]' AND ${t.endsOn} >= ${t.startsOn}`,
    ),
  ],
);
export const fees = createTable(
  "fee",
  {
    id: id(),
    publicId: text("public_id"),
    membershipId: integer("membership_id")
      .notNull()
      .references(() => memberships.id),
    source: text("source").notNull().default("monthly"),
    period: text("period").notNull(),
    dueOn: text("due_on").notNull(),
    amount: money(),
  },
  (t) => [
    uniqueIndex("fee_public").on(t.publicId),
    unique().on(t.membershipId, t.period, t.source),
    check(
      "fee_amount",
      sql`${t.amount} >= 0 AND typeof(${t.amount})='integer' AND ${t.period} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(${t.period},6) BETWEEN '01' AND '12'`,
    ),
  ],
);
export const payments = createTable(
  "payment",
  {
    id: id(),
    publicId: text("public_id"),
    feeId: integer("fee_id")
      .notNull()
      .references(() => fees.id),
    amount: money(),
    method: text("method").notNull(),
    reference: text("reference").unique(),
    recordedAt: recorded(),
  },
  (t) => [
    index("payment_lookup").on(t.feeId),
    uniqueIndex("payment_public").on(t.publicId),
    check(
      "payment_amount",
      sql`${t.amount} > 0 AND typeof(${t.amount})='integer'`,
    ),
  ],
);
export const tournaments = createTable(
  "tournament",
  {
    id: id(),
    revision: integer("revision").notNull().default(1),
    publicId: text("public_id"),
    name: text("name").notNull(),
    location: text("location"),
    date: text("date").notNull(),
    archivedAt: archived(),
  },
  (t) => [uniqueIndex("tournament_public").on(t.publicId)],
);
export const results = createTable(
  "competitionResult",
  {
    id: id(),
    publicId: text("public_id"),
    tournamentId: integer("tournament_id")
      .notNull()
      .references(() => tournaments.id),
    personId: personRef(),
    category: text("category").notNull(),
    place: integer("place"),
    observations: text("observations"),
  },
  (t) => [
    uniqueIndex("competitionResult_public").on(t.publicId),
    unique().on(t.tournamentId, t.personId, t.category),
    check("placement", sql`${t.place}>0`),
  ],
);

// Generated for each person, independent of enrollment, account and role changes.
export const registrations = createTable(
  "registration",
  {
    studentId: text("student_id").primaryKey(),
    personId: personRef().unique(),
  },
  (t) => [
    check(
      "valid_student_id",
      sql`length(${t.studentId})=12 AND substr(${t.studentId},1,4)='JDK-' AND substr(${t.studentId},5) NOT GLOB '*[^0123456789ABCDEFGHJKMNPQRSTVWXYZ]*'`,
    ),
  ],
);

export const twoFactor = createTable("twoFactor", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: timestamp("locked_until"),
});
export const schoolSettings = createTable(
  "school_settings",
  { id: integer("id").primaryKey(), config: text("config").notNull() },
  (t) => [
    check("school_settings_0", sql`id=1`),
    check("school_settings_1", sql`json_valid(config)`),
  ],
);
export const guardianAccess = createTable(
  "guardian_access",
  {
    userId: text("user_id").references(() => user.id),
    personId: integer("person_id").references(() => persons.id),
    contactId: integer("contact_id").references(() => contacts.id),
  },
  (t) => [primaryKey({ columns: [t.userId, t.personId] })],
);
export const classRoster = createTable(
  "class_roster",
  {
    sessionId: integer("session_id").references(() => classSession.id),
    personId: integer("person_id").references(() => persons.id),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.personId] })],
);
export const attendanceRevision = createTable("attendance_revision", {
  id: integer("id").primaryKey(),
  attendanceId: integer("attendance_id").references(() => attendance.id),
  previous: text("previous"),
  current: text("current"),
  actor: text("actor"),
  reason: text("reason"),
  recordedAt: integer("recorded_at"),
});
export const progressHistory = createTable("progress_history", {
  id: integer("id").primaryKey(),
  personId: integer("person_id").references(() => persons.id),
  requirementId: integer("requirement_id").references(() => rankRequirement.id),
  level: integer("level"),
  actor: text("actor"),
  recordedAt: integer("recorded_at"),
});
export const paymentReversal = createTable(
  "payment_reversal",
  {
    id: integer("id").primaryKey(),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => payments.id),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    actor: text("actor").notNull(),
    recordedAt: integer("recorded_at"),
  },
  (t) => [
    check("payment_reversal_0", sql`amount>0`),
    index("payment_reversal_lookup").on(t.paymentId),
  ],
);
export const feeAdjustment = createTable(
  "fee_adjustment",
  {
    id: integer("id").primaryKey(),
    feeId: integer("fee_id")
      .notNull()
      .references(() => fees.id),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    actor: text("actor").notNull(),
    recordedAt: integer("recorded_at"),
  },
  (t) => [
    check("fee_adjustment_0", sql`amount<>0`),
    index("fee_adjustment_lookup").on(t.feeId),
  ],
);
export const receipt = createTable(
  "receipt",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    publicId: text("public_id").notNull(),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => payments.id),
    snapshot: text("snapshot").notNull(),
  },
  (t) => [unique().on(t.paymentId), unique().on(t.publicId)],
);
export const idempotencyKey = createTable(
  "idempotency_key",
  {
    actor: text("actor"),
    operation: text("operation"),
    key: text("key"),
    digest: text("digest").notNull(),
    result: text("result"),
  },
  (t) => [primaryKey({ columns: [t.actor, t.operation, t.key] })],
);
export const writeGuard = createTable(
  "write_guard",
  { ok: integer("ok").notNull() },
  (t) => [check("write_guard_0", sql`ok=1`)],
);
export const invitation = createTable(
  "invitation",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    role: text("role").notNull(),
    personId: integer("person_id").references(() => persons.id),
    contactId: integer("contact_id").references(() => contacts.id),
    tokenHash: text("token_hash").notNull(),
    expires: integer("expires").notNull(),
    state: text("state").notNull().default("pending"),
  },
  (t) => [unique().on(t.tokenHash)],
);
export const outboxEvent = createTable(
  "outbox_event",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    payload: text("payload").notNull(),
    createdAt: integer("created_at").notNull(),
    completedAt: integer("completed_at"),
    leaseUntil: integer("lease_until"),
    attempts: integer("attempts").default(0),
  },
  (t) => [index("outbox_event_lookup").on(t.completedAt, t.leaseUntil)],
);
export const entityVersion = createTable("entity_version", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  subject: text("subject").notNull(),
  snapshot: text("snapshot").notNull(),
  actor: text("actor"),
  recordedAt: integer("recorded_at"),
});
export const permissionGrant = createTable(
  "permission_grant",
  {
    userId: text("user_id").references(() => user.id),
    permission: text("permission"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.permission] })],
);
export const auditContext = createTable(
  "audit_context",
  {
    id: integer("id").primaryKey(),
    actor: text("actor"),
    requestId: text("request_id"),
    operationId: text("operation_id"),
  },
  (t) => [check("audit_context_0", sql`id=1`)],
);
export const membershipTerms = createTable(
  "membership_terms",
  {
    id: integer("id").primaryKey(),
    membershipId: integer("membership_id")
      .notNull()
      .references(() => memberships.id),
    period: text("period").notNull(),
    monthlyFeeMinor: integer("monthly_fee_minor").notNull(),
    actor: text("actor").notNull(),
  },
  (t) => [
    check("membership_terms_0", sql`monthly_fee_minor>=0`),
    unique().on(t.membershipId, t.period),
  ],
);
export const promotionCorrection = createTable(
  "promotion_correction",
  {
    id: integer("id").primaryKey(),
    promotionId: integer("promotion_id")
      .notNull()
      .references(() => rankPromotion.id),
    actor: text("actor").notNull(),
    reason: text("reason").notNull(),
    recordedAt: integer("recorded_at").notNull(),
  },
  (t) => [unique().on(t.promotionId)],
);
export const rateLimit = createTable("rate_limit", {
  bucket: text("bucket").primaryKey(),
  total: integer("total").notNull(),
  expires: integer("expires").notNull(),
});
export const scheduleException = createTable("schedule_exception", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => classSession.id),
  originalStart: integer("original_start").notNull(),
  reason: text("reason").notNull(),
});

export const attendanceFeed = createTable("attendance_feed", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => classSession.id, { onDelete: "cascade" }),
  revision: integer("revision").notNull().default(0),
});

// SQL owns the balance calculation and its immutable ledger triggers.
export const balance = sqliteView("dojang-core_balance", {
  id: integer("id"),
  publicId: text("public_id"),
  membershipId: integer("membership_id"),
  period: text("period"),
  source: text("source"),
  dueOn: text("due_on"),
  amountMinor: integer("amount_minor"),
  outstanding: integer("outstanding"),
}).existing();

// An occurrence keeps its series position even when moved or cancelled.
export const examSeries = createTable(
  "exam_series",
  {
    publicId: text("public_id").primaryKey(),
    name: text("name").notNull(),
    rubric: text("rubric"),
    feeMinor: integer("fee_minor").notNull().default(0),
    firstDate: text("first_date").notNull(),
    intervalMonths: integer("interval_months").notNull(),
    endDate: text("end_date"),
    revision: integer("revision").notNull().default(1),
  },
  (t) => [
    check("exam_interval", sql`${t.intervalMonths} BETWEEN 1 AND 36`),
    check(
      "exam_period",
      sql`${t.endDate} IS NULL OR ${t.endDate} >= ${t.firstDate}`,
    ),
  ],
);
export const examination = createTable(
  "examination",
  {
    publicId: text("public_id").primaryKey(),
    name: text("name").notNull(),
    rubric: text("rubric"),
    feeMinor: integer("fee_minor").notNull().default(0),
    seriesId: text("series_id").references(() => examSeries.publicId),
    cycle: integer("cycle"),
    date: text("date").notNull(),
    state: text("state").notNull().default("scheduled"),
    revision: integer("revision").notNull().default(1),
  },
  (t) => [
    unique().on(t.seriesId, t.cycle),
    index("exam_calendar").on(t.date, t.state),
    check(
      "exam_position",
      sql`(${t.seriesId} IS NULL AND ${t.cycle} IS NULL) OR (${t.seriesId} IS NOT NULL AND ${t.cycle} IS NOT NULL AND ${t.cycle}>0)`,
    ),
    check(
      "exam_state",
      sql`${t.state} IN ('scheduled','completed','cancelled')`,
    ),
  ],
);
export const examRule = createTable(
  "exam_rule",
  {
    fromRank: integer("from_rank")
      .notNull()
      .references(() => ranks.id),
    toRank: integer("to_rank")
      .notNull()
      .references(() => ranks.id),
    minimumCycles: integer("minimum_cycles").notNull(),
    revision: integer("revision").notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.fromRank, t.toRank] }),
    check(
      "exam_rule_transition",
      sql`${t.fromRank} <> ${t.toRank} AND ${t.minimumCycles} BETWEEN 0 AND 120`,
    ),
  ],
);
export const examiner = createTable(
  "examiner",
  {
    examId: text("exam_id")
      .notNull()
      .references(() => examination.publicId),
    coachId: integer("coach_id")
      .notNull()
      .references(() => persons.id),
  },
  (t) => [primaryKey({ columns: [t.examId, t.coachId] })],
);
export const examCandidate = createTable(
  "exam_candidate",
  {
    examId: text("exam_id")
      .notNull()
      .references(() => examination.publicId),
    studentId: integer("student_id")
      .notNull()
      .references(() => persons.id),
    fromRank: integer("from_rank")
      .notNull()
      .references(() => ranks.id),
    toRank: integer("to_rank")
      .notNull()
      .references(() => ranks.id),
    certificate: text("certificate"),
    feeId: integer("fee_id").references(() => fees.id),
    finalScore: integer("final_score"),
    promotionId: integer("promotion_id")
      .unique()
      .references(() => rankPromotion.id),
  },
  (t) => [
    primaryKey({ columns: [t.examId, t.studentId] }),
    index("exam_by_student").on(t.studentId, t.examId),
    check("exam_candidate_transition", sql`${t.fromRank} <> ${t.toRank}`),
  ],
);

export const examGrade = createTable(
  "exam_grade",
  {
    examId: text("exam_id").notNull(),
    studentId: integer("student_id").notNull(),
    coachId: integer("coach_id").notNull(),
    scores: text("scores").notNull(),
    weighted: integer("weighted").notNull(),
    recordedAt: recorded(),
  },
  (t) => [
    primaryKey({ columns: [t.examId, t.studentId, t.coachId] }),
    foreignKey({
      columns: [t.examId, t.studentId],
      foreignColumns: [examCandidate.examId, examCandidate.studentId],
    }),
    foreignKey({
      columns: [t.examId, t.coachId],
      foreignColumns: [examiner.examId, examiner.coachId],
    }),
    check("grade_range", sql`${t.weighted} BETWEEN 0 AND 10000`),
  ],
);

export const milestone = createTable(
  "milestone",
  {
    publicId: text("public_id").primaryKey(),
    name: text("name").notNull(),
    metric: text("metric").notNull(),
    target: integer("target").notNull(),
    requirementId: integer("requirement_id").references(
      () => rankRequirement.id,
    ),
    window: text("window").notNull(),
    length: integer("length").notNull(),
    startsOn: text("starts_on").notNull(),
    repeatable: boolean("repeatable").notNull(),
    processedThrough: text("processed_through"),
    archivedAt: archived(),
  },
  (t) => [
    check(
      "milestone_bounds",
      sql`${t.target}>0 AND ${t.length}>0 AND ${t.window} IN ('days','months','cycles')`,
    ),
    check(
      "milestone_metric",
      sql`${t.metric} IN ('attendancePercent','classes','minutes','level','repetitions','passedExams','manual')`,
    ),
  ],
);

export const badge = createTable(
  "badge",
  {
    publicId: text("public_id").primaryKey(),
    milestoneId: text("milestone_id")
      .notNull()
      .references(() => milestone.publicId),
    studentId: integer("student_id")
      .notNull()
      .references(() => persons.id),
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end").notNull(),
    scope: text("scope").notNull(),
    value: integer("value").notNull(),
    actor: text("actor").notNull(),
    recordedAt: recorded(),
  },
  (t) => [
    unique().on(t.milestoneId, t.studentId, t.scope),
    index("student_badges").on(t.studentId, t.recordedAt),
    check("badge_period", sql`${t.periodStart} <= ${t.periodEnd}`),
  ],
);
export const badgeRevocation = createTable("badge_revocation", {
  badgeId: text("badge_id")
    .primaryKey()
    .references(() => badge.publicId),
  actor: text("actor").notNull(),
  reason: text("reason").notNull(),
  recordedAt: recorded(),
});

// A same-day pass can use a cycle even when the student sat a different exam.
export const examCredit = createTable(
  "exam_credit",
  {
    promotionId: integer("promotion_id")
      .notNull()
      .references(() => rankPromotion.id),
    examId: text("exam_id")
      .notNull()
      .references(() => examination.publicId),
  },
  (t) => [
    primaryKey({ columns: [t.promotionId, t.examId] }),
    index("credited_exam").on(t.examId),
  ],
);
