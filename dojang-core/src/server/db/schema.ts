import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  pgEnum,
  pgTableCreator,
  unique,
  uniqueIndex,
  text,
  timestamp,
  boolean,
  integer,
} from "drizzle-orm/pg-core";

export const createTable = pgTableCreator((name) => `dojang-core_${name}`);
export const attendanceStatus = pgEnum("attendance_status", [
  "present",
  "absent",
  "excused",
]);

export const user = createTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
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
  createdAt: timestamp("created_at").defaultNow().notNull(),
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
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const verification = createTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

const id = () => integer().primaryKey().generatedByDefaultAsIdentity();
const archived = () => timestamp("archived_at", { withTimezone: true });
const recorded = () =>
  timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull();

export const ranks = createTable("ranks", (d) => ({
  id: id(),
  archivedAt: archived(),
  name: d.varchar({ length: 250 }).notNull().unique(),
  prevRank: d.varchar({ length: 250 }),
  nextRank: d.varchar({ length: 250 }),
}));

export const rankRequirement = createTable(
  "rankRequirement",
  (d) => ({
    id: id(),
    archivedAt: archived(),
    rankId: d.integer().notNull(),
    name: d.varchar({ length: 250 }).notNull(),
    levelNeeded: d.smallint().notNull(),
    isTimeRequired: d.boolean().default(false),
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
    firstName: d.varchar({ length: 200 }).notNull(),
    lastName: d.varchar({ length: 200 }).notNull(),
    height: d.bigint({ mode: "number" }),
    weight: d.bigint({ mode: "number" }),
    currentRank: d.integer().notNull(),
    createdAt: d.timestamp("created_at").defaultNow().notNull(),
    userId: d
      .text("user_id")
      .references(() => user.id, { onDelete: "set null" }),
    isCoach: d.boolean().notNull().default(false),
    birthDate: d.date("birthDate").notNull(),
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
  name: d.varchar({ length: 200 }).notNull(),
}));

export const personGroup = createTable(
  "personGroup",
  (d) => ({
    id: id(),
    personId: d.integer().notNull(),
    groupId: d.integer().notNull(),
    createdAt: d.timestamp("created_at").defaultNow().notNull(),
    removedAt: d.timestamp("removed_at"),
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
    startTime: d.timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: d.timestamp("end_time", { withTimezone: true }).notNull(),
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
    status: attendanceStatus("status").notNull(),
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
    unique("one_attendance").on(t.sessionId, t.personId),
  ],
);

export const rankRequirementPerson = createTable(
  "rankRequirementPerson",
  (d) => ({
    id: id(),
    requirementId: d.integer("requirement_id").notNull(),
    personId: d.integer("person_id").notNull(),
    level: d.smallint().notNull(),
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
    success: d.boolean(),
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
