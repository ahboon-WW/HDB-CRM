import {
  users,
  owners,
  tasks,
  type User,
  type UpsertUser,
  type Owner,
  type InsertOwner,
  type UpdateOwner,
  type Task,
  type InsertTask,
  type UpdateTask,
  type OwnerWithTasks,
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Owner operations
  getOwners(userId: string): Promise<Owner[]>;
  getOwnerById(id: string, userId: string): Promise<OwnerWithTasks | undefined>;
  createOwner(owner: InsertOwner, userId: string): Promise<Owner>;
  updateOwner(id: string, owner: UpdateOwner, userId: string): Promise<Owner | undefined>;

  // Task operations
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, task: UpdateTask): Promise<Task | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Owner operations
  async getOwners(userId: string): Promise<Owner[]> {
    return await db.select().from(owners).where(eq(owners.userId, userId));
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
}

export const storage = new DatabaseStorage();
