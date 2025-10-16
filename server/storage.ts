import {
  users,
  owners,
  tasks,
  notes,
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
  }): Promise<Owner[]>;
  getOwnerById(id: string, userId: string): Promise<OwnerWithTasks | undefined>;
  createOwner(owner: InsertOwner, userId: string): Promise<Owner>;
  updateOwner(id: string, owner: UpdateOwner, userId: string): Promise<Owner | undefined>;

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
    
    return await db.select().from(owners).where(and(...conditions));
  }

  async getOwnerById(id: string, userId: string): Promise<OwnerWithTasks | undefined> {
    const [owner] = await db.select().from(owners).where(
      and(eq(owners.id, id), eq(owners.userId, userId))
    );

    if (!owner) {
      return undefined;
    }

    const ownerTasks = await db.select().from(tasks).where(eq(tasks.ownerId, id));

    return {
      ...owner,
      tasks: ownerTasks,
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
}

export const storage = new DatabaseStorage();
