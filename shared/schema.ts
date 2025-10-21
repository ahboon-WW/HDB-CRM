import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  boolean,
  text,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User roles enum
export const UserRole = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
} as const;

export type UserRoleType = typeof UserRole[keyof typeof UserRole];

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { length: 20 }).notNull().default(UserRole.USER),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = Omit<typeof users.$inferSelect, 'password'>;

// Login schema
export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

// User creation schema (for admin)
export const createUserSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  role: z.enum([UserRole.ADMIN, UserRole.MANAGER, UserRole.USER]).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;

// Pipeline stages enum for type safety
export const PipelineStage = {
  NEW_LEAD: 'New Lead',
  CONTACTED: 'Contacted',
  PROPOSAL_SENT: 'Proposal Sent',
  NEGOTIATING: 'Negotiating',
  WON: 'Won',
  LOST: 'Lost',
} as const;

export type PipelineStageType = typeof PipelineStage[keyof typeof PipelineStage];

// Owner (HDB flat owner/lead) table
export const owners = pgTable("owners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  teamId: varchar("team_id").references(() => teams.id, { onDelete: 'set null' }),
  assignedUserId: varchar("assigned_user_id").references(() => users.id, { onDelete: 'set null' }),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 255 }),
  propertyAddress: text("property_address").notNull(),
  postalCode: varchar("postal_code", { length: 6 }),
  district: varchar("district", { length: 100 }),
  leadSource: varchar("lead_source", { length: 100 }),
  referrerName: varchar("referrer_name", { length: 255 }),
  pipelineStage: varchar("pipeline_stage", { length: 50 }).notNull().default(PipelineStage.NEW_LEAD),
  isSeniorLivingCandidate: boolean("is_senior_living_candidate").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_owners_user_id").on(table.userId),
  index("idx_owners_pipeline_stage").on(table.pipelineStage),
  index("idx_owners_team_id").on(table.teamId),
  index("idx_owners_assigned_user_id").on(table.assignedUserId),
  index("idx_owners_district").on(table.district),
]);

// Owner relations
export const ownersRelations = relations(owners, ({ one, many }) => ({
  user: one(users, {
    fields: [owners.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [owners.teamId],
    references: [teams.id],
  }),
  assignedUser: one(users, {
    fields: [owners.assignedUserId],
    references: [users.id],
  }),
  tasks: many(tasks),
  notes: many(notes),
  ownerTags: many(ownerTags),
}));

// Task table for follow-up reminders
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => owners.id, { onDelete: 'cascade' }),
  description: text("description").notNull(),
  dueDate: timestamp("due_date").notNull(),
  isCompleted: boolean("is_completed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_tasks_owner_id").on(table.ownerId),
  index("idx_tasks_due_date").on(table.dueDate),
]);

// Task relations
export const tasksRelations = relations(tasks, ({ one }) => ({
  owner: one(owners, {
    fields: [tasks.ownerId],
    references: [owners.id],
  }),
}));

// Notes table for owner comments
export const notes = pgTable("notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => owners.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_notes_owner_id").on(table.ownerId),
  index("idx_notes_user_id").on(table.userId),
]);

// Notes relations
export const notesRelations = relations(notes, ({ one }) => ({
  owner: one(owners, {
    fields: [notes.ownerId],
    references: [owners.id],
  }),
  user: one(users, {
    fields: [notes.userId],
    references: [users.id],
  }),
}));

// Zod schemas for validation
export const insertOwnerSchema = createInsertSchema(owners, {
  name: z.string().min(1, "Name is required").max(255),
  phone: z.string().max(50).optional(),
  email: z.string().email("Invalid email").max(255).optional(),
  propertyAddress: z.string().min(1, "Property address is required"),
  postalCode: z.string().regex(/^\d{6}$/, "Postal code must be 6 digits").optional(),
  leadSource: z.string().max(100).optional(),
  referrerName: z.string().max(255).optional(),
  pipelineStage: z.string().optional(),
  isSeniorLivingCandidate: z.boolean().optional(),
  teamId: z.string().optional(),
  assignedUserId: z.string().optional(),
}).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const updateOwnerSchema = insertOwnerSchema.partial();

export const insertTaskSchema = createInsertSchema(tasks, {
  description: z.string().min(1, "Description is required"),
  dueDate: z.coerce.date(),
  isCompleted: z.boolean().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTaskSchema = createInsertSchema(tasks, {
  description: z.string().min(1, "Description is required").optional(),
  dueDate: z.coerce.date().optional(),
  isCompleted: z.boolean().optional(),
}).omit({
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNoteSchema = createInsertSchema(notes, {
  content: z.string().min(1, "Content is required"),
  isPinned: z.boolean().optional(),
}).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const updateNoteSchema = createInsertSchema(notes, {
  content: z.string().min(1, "Content is required").optional(),
  isPinned: z.boolean().optional(),
}).omit({
  id: true,
  ownerId: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

// TypeScript types
export type InsertOwner = z.infer<typeof insertOwnerSchema>;
export type UpdateOwner = z.infer<typeof updateOwnerSchema>;
export type Owner = typeof owners.$inferSelect;

export type InsertTask = z.infer<typeof insertTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
export type Task = typeof tasks.$inferSelect;

export type InsertNote = z.infer<typeof insertNoteSchema>;
export type UpdateNote = z.infer<typeof updateNoteSchema>;
export type Note = typeof notes.$inferSelect;

// Teams table
export const teams = pgTable("teams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User-Teams junction table with roles
export const userTeams = pgTable("user_teams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  teamId: varchar("team_id").notNull().references(() => teams.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_user_teams_user_id").on(table.userId),
  index("idx_user_teams_team_id").on(table.teamId),
]);

// Activity log for tracking changes
export const activityLog = pgTable("activity_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  ownerId: varchar("owner_id").references(() => owners.id, { onDelete: 'cascade' }),
  action: varchar("action", { length: 100 }).notNull(), // e.g., "created", "updated", "assigned"
  details: text("details"), // JSON string with change details
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_activity_log_user_id").on(table.userId),
  index("idx_activity_log_owner_id").on(table.ownerId),
  index("idx_activity_log_created_at").on(table.createdAt),
]);

// Team relations
export const teamsRelations = relations(teams, ({ many }) => ({
  userTeams: many(userTeams),
  owners: many(owners),
}));

// User-Teams relations
export const userTeamsRelations = relations(userTeams, ({ one }) => ({
  user: one(users, {
    fields: [userTeams.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [userTeams.teamId],
    references: [teams.id],
  }),
}));

// Activity log relations
export const activityLogRelations = relations(activityLog, ({ one }) => ({
  user: one(users, {
    fields: [activityLog.userId],
    references: [users.id],
  }),
  owner: one(owners, {
    fields: [activityLog.ownerId],
    references: [owners.id],
  }),
}));

// Tags table
export const tags = pgTable("tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 100 }).notNull(),
  color: varchar("color", { length: 50 }).notNull().default('#3b82f6'), // Default blue color
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_tags_user_id").on(table.userId),
  index("idx_tags_name").on(table.name),
]);

// Owner-Tags junction table
export const ownerTags = pgTable("owner_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => owners.id, { onDelete: 'cascade' }),
  tagId: varchar("tag_id").notNull().references(() => tags.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_owner_tags_owner_id").on(table.ownerId),
  index("idx_owner_tags_tag_id").on(table.tagId),
]);

// Tags relations
export const tagsRelations = relations(tags, ({ one, many }) => ({
  user: one(users, {
    fields: [tags.userId],
    references: [users.id],
  }),
  ownerTags: many(ownerTags),
}));

// Owner-Tags relations
export const ownerTagsRelations = relations(ownerTags, ({ one }) => ({
  owner: one(owners, {
    fields: [ownerTags.ownerId],
    references: [owners.id],
  }),
  tag: one(tags, {
    fields: [ownerTags.tagId],
    references: [tags.id],
  }),
}));

// Team schemas
export const insertTeamSchema = createInsertSchema(teams, {
  name: z.string().min(1, "Team name is required").max(255),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTeamSchema = insertTeamSchema.partial();

export const insertUserTeamSchema = createInsertSchema(userTeams).omit({
  id: true,
  createdAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLog, {
  action: z.string().min(1, "Action is required"),
  details: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
});

// Tag schemas
export const insertTagSchema = createInsertSchema(tags, {
  name: z.string().min(1, "Tag name is required").max(100),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid color format (use hex color)").optional(),
}).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTagSchema = insertTagSchema.partial();

export const insertOwnerTagSchema = createInsertSchema(ownerTags).omit({
  id: true,
  createdAt: true,
});

// TypeScript types
export type Team = typeof teams.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type UpdateTeam = z.infer<typeof updateTeamSchema>;

export type UserTeam = typeof userTeams.$inferSelect;
export type InsertUserTeam = z.infer<typeof insertUserTeamSchema>;

export type ActivityLog = typeof activityLog.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;

export type Tag = typeof tags.$inferSelect;
export type InsertTag = z.infer<typeof insertTagSchema>;
export type UpdateTag = z.infer<typeof updateTagSchema>;

export type OwnerTag = typeof ownerTags.$inferSelect;
export type InsertOwnerTag = z.infer<typeof insertOwnerTagSchema>;

// Extended owner with tasks and notes
export type OwnerWithTasks = Owner & { tasks: Task[]; tags?: Tag[] };
export type NoteWithUser = Note & { user: User };
export type TeamWithUsers = Team & { userTeams: (UserTeam & { user: User })[] };
export type OwnerWithTags = Owner & { ownerTags: (OwnerTag & { tag: Tag })[] };
