import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  foreignKey,
  sqliteTableCreator,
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

export const ranks = createTable("ranks", (d) => ({
  id: id(),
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
}));

export const rankRequirement = createTable(
  "rankRequirement",
  (d) => ({
    id: id(),
    archivedAt: archived(),
    rankId: d.integer().notNull(),
    name: d.text({ length: 250 }).notNull(),
    levelNeeded: d.integer().notNull(),
    unit: text("unit").notNull().default("level"),
    isTimeRequired: d.integer({ mode: "boolean" }).default(false),
  }),
  (t) => [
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
    foreignKey({
      name: "person_rank",
      columns: [t.currentRank],
      foreignColumns: [ranks.id],
    }).onDelete("restrict"),
    check("positive_measurements", sql`${t.height} > 0 AND ${t.weight} > 0`),
  ],
);

export const groups = createTable("groups", (d) => ({
  id: id(),
  archivedAt: archived(),
  name: d.text({ length: 200 }).notNull(),
}));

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
    archivedAt: archived(),
    scheduleId: integer("schedule_id").references(() => schedules.id),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
    coachId: d.integer("coach_id").notNull(),
  }),
  (t) => [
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
    sessionId: d.integer("session_id").notNull(),
    personId: d.integer("person_id").notNull(),
    status: text("status", {
      enum: ["present", "absent", "excused"],
    }).notNull(),
    description: d.text(),
    recordedAt: recorded(),
  }),
  (t) => [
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
    recordedAt: recorded(),
    fromRank: d.integer().notNull(),
    toRank: d.integer().notNull(),
    success: d.integer({ mode: "boolean" }),
    observations: d.text(),
    coachId: d.integer().notNull(),
    studentId: d.integer().notNull(),
  }),
  (t) => [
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

export const auditEvents = createTable("audit_event", (d) => ({
  id: id(),
  recordedAt: recorded(),
  actorId: d.text("actor_id").notNull(),
  action: d.text().notNull(),
  recordId: d.integer("record_id").notNull(),
}));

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

export const contacts = createTable("contacts", {
  id: id(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  address: text("address"),
  archivedAt: archived(),
});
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
    personId: personRef(),
    plan: text("plan").notNull(),
    monthlyFee: integer("monthly_fee_minor").notNull(),
    currency: text("currency").notNull(),
    startsOn: text("starts_on").notNull(),
    endsOn: text("ends_on"),
  },
  (t) => [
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
    membershipId: integer("membership_id")
      .notNull()
      .references(() => memberships.id),
    period: text("period").notNull(),
    dueOn: text("due_on").notNull(),
    amount: money(),
  },
  (t) => [
    unique().on(t.membershipId, t.period),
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
    feeId: integer("fee_id")
      .notNull()
      .references(() => fees.id),
    amount: money(),
    method: text("method").notNull(),
    reference: text("reference").unique(),
    recordedAt: recorded(),
  },
  (t) => [
    check(
      "payment_amount",
      sql`${t.amount} > 0 AND typeof(${t.amount})='integer'`,
    ),
  ],
);
export const tournaments = createTable("tournament", {
  id: id(),
  name: text("name").notNull(),
  location: text("location"),
  date: text("date").notNull(),
  archivedAt: archived(),
});
export const results = createTable(
  "competitionResult",
  {
    id: id(),
    tournamentId: integer("tournament_id")
      .notNull()
      .references(() => tournaments.id),
    personId: personRef(),
    category: text("category").notNull(),
    place: integer("place"),
    observations: text("observations"),
  },
  (t) => [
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
