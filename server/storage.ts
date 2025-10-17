import {
  users,
  owners,
  tasks,
  notes,
  teams,
  userTeams,
  activityLog,
  tags,
  ownerTags,
  type User,
  type UpsertUser,
  type Owner,
  type InsertOwner,
  type UpdateOwner,
  type Task,
  type InsertTask,
  type UpdateTask,
  type OwnerWithTasks,
  type Note,
  type InsertNote,
  type UpdateNote,
  type NoteWithUser,
  type Team,
  type InsertTeam,
  type UpdateTeam,
  type UserTeam,
  type InsertUserTeam,
  type ActivityLog,
  type InsertActivityLog,
  type TeamWithUsers,
  type Tag,
  type InsertTag,
  type UpdateTag,
  type OwnerTag,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, inArray, sql, count, lt } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<(User & { password: string }) | undefined>;
  getUserWithPassword(id: string): Promise<(User & { password: string }) | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  deleteUser(id: string): Promise<void>;

  // Owner operations
  getOwners(userId: string, filters?: {
    search?: string;
    stages?: string[];
    leadSources?: string[];
    tags?: string[];
    seniorLiving?: boolean;
    districts?: string[];
  }): Promise<Owner[]>;
  getOwnerById(id: string, userId: string): Promise<OwnerWithTasks | undefined>;
  createOwner(owner: InsertOwner, userId: string): Promise<Owner>;
  updateOwner(id: string, owner: UpdateOwner, userId: string): Promise<Owner | undefined>;
  getUniqueDistricts(userId: string): Promise<string[]>;

  // Task operations
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, task: UpdateTask): Promise<Task | undefined>;

  // Note operations
  getNotesByOwnerId(ownerId: string): Promise<NoteWithUser[]>;
  createNote(note: InsertNote, userId: string): Promise<Note>;
  updateNote(id: string, note: UpdateNote, userId: string): Promise<Note | undefined>;
  deleteNote(id: string, userId: string): Promise<void>;

  // Analytics operations
  getAnalytics(userId: string): Promise<{
    totalOwners: number;
    ownersByStage: Record<string, number>;
    ownersBySource: Record<string, number>;
    conversionRate: number;
    ownersOverTime: Array<{ date: string; count: number }>;
    tasksStats: {
      total: number;
      completed: number;
      overdue: number;
    };
  }>;

  // Team operations
  getAllTeams(): Promise<TeamWithUsers[]>;
  getTeamById(id: string): Promise<TeamWithUsers | undefined>;
  createTeam(team: InsertTeam): Promise<Team>;
  updateTeam(id: string, team: UpdateTeam): Promise<Team | undefined>;
  deleteTeam(id: string): Promise<void>;
  
  // User-Team operations
  addUserToTeam(userId: string, teamId: string): Promise<UserTeam>;
  removeUserFromTeam(userId: string, teamId: string): Promise<void>;
  getUserTeams(userId: string): Promise<Team[]>;
  getTeamMembers(teamId: string): Promise<User[]>;
  
  // Activity log operations
  logActivity(activity: InsertActivityLog): Promise<ActivityLog>;
  getActivitiesByOwner(ownerId: string, limit?: number): Promise<(ActivityLog & { user: User })[]>;
  getRecentActivities(userId: string, limit?: number): Promise<(ActivityLog & { user: User })[]>;
  
  // Owner assignment
  assignOwner(ownerId: string, assignedUserId: string, userId: string): Promise<Owner | undefined>;
  
  // Tag operations
  getTags(userId: string): Promise<Tag[]>;
  getTagById(id: string, userId: string): Promise<Tag | undefined>;
  createTag(tag: InsertTag, userId: string): Promise<Tag>;
  updateTag(id: string, tag: UpdateTag, userId: string): Promise<Tag | undefined>;
  deleteTag(id: string, userId: string): Promise<void>;
  
  // Owner-Tag operations
  getOwnerTags(ownerId: string): Promise<Tag[]>;
  addTagToOwner(ownerId: string, tagId: string): Promise<OwnerTag>;
  removeTagFromOwner(ownerId: string, tagId: string): Promise<void>;
  
  // Tag analytics
  getTagAnalytics(userId: string): Promise<Array<{ tag: Tag; ownerCount: number }>>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<(User & { password: string }) | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user as any;
  }

  async getUserWithPassword(id: string): Promise<(User & { password: string }) | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user as any;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    
    // Return without password
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    
    if (!user) return undefined;
    
    // Return without password
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users);
    return allUsers;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Owner operations
  async getOwners(userId: string, filters?: {
    search?: string;
    stages?: string[];
    leadSources?: string[];
    tags?: string[];
    seniorLiving?: boolean;
    districts?: string[];
  }): Promise<Owner[]> {
    const conditions: any[] = [eq(owners.userId, userId)];
    
    // Search filter (name, email, phone, address)
    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      conditions.push(
        or(
          like(owners.name, searchTerm),
          like(owners.email, searchTerm),
          like(owners.phone, searchTerm),
          like(owners.propertyAddress, searchTerm)
        )
      );
    }
    
    // Stage filter
    if (filters?.stages && filters.stages.length > 0) {
      conditions.push(inArray(owners.pipelineStage, filters.stages));
    }
    
    // Lead source filter
    if (filters?.leadSources && filters.leadSources.length > 0) {
      conditions.push(inArray(owners.leadSource, filters.leadSources));
    }
    
    // District filter
    if (filters?.districts && filters.districts.length > 0) {
      conditions.push(inArray(owners.district, filters.districts));
    }
    
    // Senior living candidate filter
    if (filters?.seniorLiving) {
      conditions.push(eq(owners.isSeniorLivingCandidate, true));
    }
    
    // If filtering by tags, we need to join with ownerTags table
    if (filters?.tags && filters.tags.length > 0) {
      // Get owner IDs that have any of the selected tags
      const ownersWithTags = await db
        .selectDistinct({ ownerId: ownerTags.ownerId })
        .from(ownerTags)
        .where(inArray(ownerTags.tagId, filters.tags));
      
      const ownerIds = ownersWithTags.map(row => row.ownerId);
      
      if (ownerIds.length > 0) {
        conditions.push(inArray(owners.id, ownerIds));
      } else {
        // No owners match the tag filter, return empty array
        return [];
      }
    }
    
    return await db.select().from(owners).where(and(...conditions));
  }

  async getUniqueDistricts(userId: string): Promise<string[]> {
    const result = await db
      .selectDistinct({ district: owners.district })
      .from(owners)
      .where(and(
        eq(owners.userId, userId),
        sql`${owners.district} IS NOT NULL AND ${owners.district} != ''`
      ));
    
    return result
      .map(row => row.district)
      .filter((d): d is string => d !== null && d !== '')
      .sort();
  }

  async getOwnerById(id: string, userId: string): Promise<OwnerWithTasks | undefined> {
    const [owner] = await db.select().from(owners).where(
      and(eq(owners.id, id), eq(owners.userId, userId))
    );

    if (!owner) {
      return undefined;
    }

    const ownerTasks = await db.select().from(tasks).where(eq(tasks.ownerId, id));
    const ownerTagsList = await this.getOwnerTags(id);

    return {
      ...owner,
      tasks: ownerTasks,
      tags: ownerTagsList,
    };
  }

  async createOwner(ownerData: InsertOwner, userId: string): Promise<Owner> {
    const [owner] = await db
      .insert(owners)
      .values({
        ...ownerData,
        userId,
      })
      .returning();
    return owner;
  }

  async updateOwner(id: string, ownerData: UpdateOwner, userId: string): Promise<Owner | undefined> {
    const [owner] = await db
      .update(owners)
      .set({
        ...ownerData,
        updatedAt: new Date(),
      })
      .where(and(eq(owners.id, id), eq(owners.userId, userId)))
      .returning();
    return owner;
  }

  // Task operations
  async createTask(taskData: InsertTask): Promise<Task> {
    const [task] = await db
      .insert(tasks)
      .values(taskData)
      .returning();
    return task;
  }

  async updateTask(id: string, taskData: UpdateTask): Promise<Task | undefined> {
    const [task] = await db
      .update(tasks)
      .set({
        ...taskData,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, id))
      .returning();
    return task;
  }

  // Note operations
  async getNotesByOwnerId(ownerId: string): Promise<NoteWithUser[]> {
    const ownerNotes = await db
      .select({
        note: notes,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(notes)
      .innerJoin(users, eq(notes.userId, users.id))
      .where(eq(notes.ownerId, ownerId))
      .orderBy(notes.createdAt);

    return ownerNotes.map((row) => ({
      ...row.note,
      user: row.user,
    }));
  }

  async createNote(noteData: InsertNote, userId: string): Promise<Note> {
    const [note] = await db
      .insert(notes)
      .values({
        ...noteData,
        userId,
      })
      .returning();
    return note;
  }

  async updateNote(id: string, noteData: UpdateNote, userId: string): Promise<Note | undefined> {
    const [note] = await db
      .update(notes)
      .set({
        ...noteData,
        updatedAt: new Date(),
      })
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .returning();
    return note;
  }

  async deleteNote(id: string, userId: string): Promise<void> {
    await db.delete(notes).where(and(eq(notes.id, id), eq(notes.userId, userId)));
  }

  // Analytics operations
  async getAnalytics(userId: string) {
    // Get all owners for the user
    const allOwners = await db.select().from(owners).where(eq(owners.userId, userId));
    
    // Calculate total owners
    const totalOwners = allOwners.length;
    
    // Calculate owners by stage
    const ownersByStage: Record<string, number> = {};
    allOwners.forEach(owner => {
      ownersByStage[owner.pipelineStage] = (ownersByStage[owner.pipelineStage] || 0) + 1;
    });
    
    // Calculate owners by source
    const ownersBySource: Record<string, number> = {};
    allOwners.forEach(owner => {
      const source = owner.leadSource || 'Unknown';
      ownersBySource[source] = (ownersBySource[source] || 0) + 1;
    });
    
    // Calculate conversion rate
    const wonCount = ownersByStage['Won'] || 0;
    const lostCount = ownersByStage['Lost'] || 0;
    const totalCompleted = wonCount + lostCount;
    const conversionRate = totalCompleted > 0 ? (wonCount / totalCompleted) * 100 : 0;
    
    // Calculate owners over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const ownersOverTime: Array<{ date: string; count: number }> = [];
    const dailyCounts: Record<string, number> = {};
    
    allOwners.forEach(owner => {
      if (owner.createdAt && owner.createdAt >= thirtyDaysAgo) {
        const dateStr = owner.createdAt.toISOString().split('T')[0];
        dailyCounts[dateStr] = (dailyCounts[dateStr] || 0) + 1;
      }
    });
    
    // Fill in missing dates with 0
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      ownersOverTime.push({
        date: dateStr,
        count: dailyCounts[dateStr] || 0,
      });
    }
    
    // Get tasks for all owners
    const ownerIds = allOwners.map(o => o.id);
    const allTasks = ownerIds.length > 0 
      ? await db.select().from(tasks).where(inArray(tasks.ownerId, ownerIds))
      : [];
    
    // Calculate task stats
    const completedTasks = allTasks.filter(t => t.isCompleted).length;
    const overdueTasks = allTasks.filter(t => !t.isCompleted && t.dueDate < new Date()).length;
    
    return {
      totalOwners,
      ownersByStage,
      ownersBySource,
      conversionRate,
      ownersOverTime,
      tasksStats: {
        total: allTasks.length,
        completed: completedTasks,
        overdue: overdueTasks,
      },
    };
  }

  // Team operations
  async getAllTeams(): Promise<TeamWithUsers[]> {
    const allTeams = await db
      .select({
        team: teams,
        userTeam: userTeams,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(teams)
      .leftJoin(userTeams, eq(teams.id, userTeams.teamId))
      .leftJoin(users, eq(userTeams.userId, users.id));

    const teamsMap = new Map<string, TeamWithUsers>();
    
    allTeams.forEach(row => {
      if (!teamsMap.has(row.team.id)) {
        teamsMap.set(row.team.id, {
          ...row.team,
          userTeams: [],
        });
      }
      
      if (row.userTeam && row.user) {
        teamsMap.get(row.team.id)!.userTeams.push({
          ...row.userTeam,
          user: row.user as User,
        });
      }
    });

    return Array.from(teamsMap.values());
  }

  async getTeamById(id: string): Promise<TeamWithUsers | undefined> {
    const teamData = await db
      .select({
        team: teams,
        userTeam: userTeams,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(teams)
      .leftJoin(userTeams, eq(teams.id, userTeams.teamId))
      .leftJoin(users, eq(userTeams.userId, users.id))
      .where(eq(teams.id, id));

    if (teamData.length === 0) return undefined;

    const team = teamData[0].team;
    const teamWithUsers: TeamWithUsers = {
      ...team,
      userTeams: teamData
        .filter(row => row.userTeam && row.user)
        .map(row => ({
          ...row.userTeam!,
          user: row.user as User,
        })),
    };

    return teamWithUsers;
  }

  async createTeam(teamData: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(teamData).returning();
    return team;
  }

  async updateTeam(id: string, teamData: UpdateTeam): Promise<Team | undefined> {
    const [team] = await db
      .update(teams)
      .set({
        ...teamData,
        updatedAt: new Date(),
      })
      .where(eq(teams.id, id))
      .returning();
    return team;
  }

  async deleteTeam(id: string): Promise<void> {
    await db.delete(teams).where(eq(teams.id, id));
  }

  // User-Team operations
  async addUserToTeam(userId: string, teamId: string): Promise<UserTeam> {
    const [userTeam] = await db
      .insert(userTeams)
      .values({ userId, teamId })
      .returning();
    return userTeam;
  }

  async removeUserFromTeam(userId: string, teamId: string): Promise<void> {
    await db
      .delete(userTeams)
      .where(and(eq(userTeams.userId, userId), eq(userTeams.teamId, teamId)));
  }

  async getUserTeams(userId: string): Promise<Team[]> {
    const userTeamsData = await db
      .select({ team: teams })
      .from(userTeams)
      .innerJoin(teams, eq(userTeams.teamId, teams.id))
      .where(eq(userTeams.userId, userId));
    return userTeamsData.map(row => row.team);
  }

  async getTeamMembers(teamId: string): Promise<User[]> {
    const members = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(userTeams)
      .innerJoin(users, eq(userTeams.userId, users.id))
      .where(eq(userTeams.teamId, teamId));
    return members;
  }

  // Activity log operations
  async logActivity(activityData: InsertActivityLog): Promise<ActivityLog> {
    const [activity] = await db
      .insert(activityLog)
      .values(activityData)
      .returning();
    return activity;
  }

  async getActivitiesByOwner(ownerId: string, limit: number = 20): Promise<(ActivityLog & { user: User })[]> {
    const activities = await db
      .select({
        activity: activityLog,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(activityLog)
      .innerJoin(users, eq(activityLog.userId, users.id))
      .where(eq(activityLog.ownerId, ownerId))
      .orderBy(sql`${activityLog.createdAt} DESC`)
      .limit(limit);

    return activities.map(row => ({
      ...row.activity,
      user: row.user as User,
    }));
  }

  async getRecentActivities(userId: string, limit: number = 50): Promise<(ActivityLog & { user: User })[]> {
    // Get activities for all owners belonging to the user
    const userOwners = await db.select({ id: owners.id }).from(owners).where(eq(owners.userId, userId));
    const ownerIds = userOwners.map(o => o.id);

    if (ownerIds.length === 0) return [];

    const activities = await db
      .select({
        activity: activityLog,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(activityLog)
      .innerJoin(users, eq(activityLog.userId, users.id))
      .where(inArray(activityLog.ownerId, ownerIds))
      .orderBy(sql`${activityLog.createdAt} DESC`)
      .limit(limit);

    return activities.map(row => ({
      ...row.activity,
      user: row.user as User,
    }));
  }

  // Owner assignment
  async assignOwner(ownerId: string, assignedUserId: string, userId: string): Promise<Owner | undefined> {
    const [owner] = await db
      .update(owners)
      .set({
        assignedUserId,
        updatedAt: new Date(),
      })
      .where(and(eq(owners.id, ownerId), eq(owners.userId, userId)))
      .returning();
    return owner;
  }

  // Tag operations
  async getTags(userId: string): Promise<Tag[]> {
    return await db
      .select()
      .from(tags)
      .where(eq(tags.userId, userId))
      .orderBy(tags.name);
  }

  async getTagById(id: string, userId: string): Promise<Tag | undefined> {
    const [tag] = await db
      .select()
      .from(tags)
      .where(and(eq(tags.id, id), eq(tags.userId, userId)));
    return tag;
  }

  async createTag(tag: InsertTag, userId: string): Promise<Tag> {
    const [newTag] = await db
      .insert(tags)
      .values({ ...tag, userId })
      .returning();
    return newTag;
  }

  async updateTag(id: string, tag: UpdateTag, userId: string): Promise<Tag | undefined> {
    const [updatedTag] = await db
      .update(tags)
      .set({ ...tag, updatedAt: new Date() })
      .where(and(eq(tags.id, id), eq(tags.userId, userId)))
      .returning();
    return updatedTag;
  }

  async deleteTag(id: string, userId: string): Promise<void> {
    await db
      .delete(tags)
      .where(and(eq(tags.id, id), eq(tags.userId, userId)));
  }

  // Owner-Tag operations
  async getOwnerTags(ownerId: string): Promise<Tag[]> {
    const result = await db
      .select({
        tag: tags,
      })
      .from(ownerTags)
      .innerJoin(tags, eq(ownerTags.tagId, tags.id))
      .where(eq(ownerTags.ownerId, ownerId));
    return result.map(r => r.tag);
  }

  async addTagToOwner(ownerId: string, tagId: string): Promise<OwnerTag> {
    const [ownerTag] = await db
      .insert(ownerTags)
      .values({ ownerId, tagId })
      .returning();
    return ownerTag;
  }

  async removeTagFromOwner(ownerId: string, tagId: string): Promise<void> {
    await db
      .delete(ownerTags)
      .where(and(eq(ownerTags.ownerId, ownerId), eq(ownerTags.tagId, tagId)));
  }

  // Tag analytics
  async getTagAnalytics(userId: string): Promise<Array<{ tag: Tag; ownerCount: number }>> {
    const result = await db
      .select({
        tag: tags,
        ownerCount: count(ownerTags.id).as('owner_count'),
      })
      .from(tags)
      .leftJoin(ownerTags, eq(tags.id, ownerTags.tagId))
      .where(eq(tags.userId, userId))
      .groupBy(tags.id)
      .orderBy(sql`owner_count DESC`);
    
    return result.map(r => ({
      tag: r.tag,
      ownerCount: Number(r.ownerCount),
    }));
  }
}

export const storage = new DatabaseStorage();
