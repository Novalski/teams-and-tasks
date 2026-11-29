import { TASK_LIMITS, TEAM_LIMITS } from "@teams-and-tasks/contracts";
import { sql } from "drizzle-orm";
import {
  date,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { TASK_STATUSES } from "../../../domain/entities/task.js";

export const taskStatusEnum = pgEnum("task_status", TASK_STATUSES);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
};

/** Nome do índice único de `teams.name`, usado para reconhecer a violação no repositório. */
export const TEAMS_NAME_UNIQUE_INDEX = "teams_name_lower_unique";

export const teams = pgTable(
  "teams",
  {
    id: uuid("id").primaryKey(),
    name: varchar("name", { length: TEAM_LIMITS.NAME_MAX }).notNull(),
    colorHex: varchar("color_hex", { length: 7 }).notNull(),
    description: varchar("description", { length: TEAM_LIMITS.DESCRIPTION_MAX }),
    ...timestamps,
  },
  (table) => [
    // Nome único sem diferenciar maiúsculas ("Frontend" == "frontend").
    uniqueIndex(TEAMS_NAME_UNIQUE_INDEX).on(sql`lower(${table.name})`),
  ],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey(),
    title: varchar("title", { length: TASK_LIMITS.TITLE_MAX }).notNull(),
    description: text("description"),
    status: taskStatusEnum("status").notNull().default("pending"),
    dueDate: date("due_date", { mode: "string" }),
    ...timestamps,
  },
  (table) => [
    index("tasks_status_idx").on(table.status),
    index("tasks_created_at_idx").on(table.createdAt),
    index("tasks_due_date_idx").on(table.dueDate),
    // Busca com ILIKE '%texto%' (requer a extensão pg_trgm, habilitada na migration 0001).
    index("tasks_title_trgm_idx").using("gin", table.title.op("gin_trgm_ops")),
    index("tasks_description_trgm_idx").using("gin", table.description.op("gin_trgm_ops")),
  ],
);

export const taskTeams = pgTable(
  "task_teams",
  {
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.teamId] }),
    index("task_teams_team_id_idx").on(table.teamId),
  ],
);
