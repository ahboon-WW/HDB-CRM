import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin, hashPassword, verifyPassword } from "./auth";
import { 
  insertOwnerSchema, 
  updateOwnerSchema, 
  insertTaskSchema, 
  updateTaskSchema,
  insertNoteSchema,
  updateNoteSchema,
  loginSchema,
  createUserSchema,
  UserRole,
  insertTeamSchema,
  updateTeamSchema,
  insertTagSchema,
  updateTagSchema
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware setup
  await setupAuth(app);

  // ===== AUTH ROUTES =====
  
  // Login
  app.post('/api/auth/login', async (req: any, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const isValid = await verifyPassword(password, user.password);
      
      if (!isValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Regenerate session to prevent session fixation attacks
      req.session.regenerate((err: any) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ message: "Login failed" });
        }
        
        // Set session data
        req.session.userId = user.id;
        
        // Save session
        req.session.save((err: any) => {
          if (err) {
            console.error("Session save error:", err);
            return res.status(500).json({ message: "Login failed" });
          }
          
          // Return user without password
          const { password: _, ...userWithoutPassword } = user;
          res.json(userWithoutPassword);
        });
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Logout
  app.post('/api/auth/logout', (req: any, res) => {
    req.session.destroy((err: any) => {
      if (err) {
        console.error("Session destroy error:", err);
        return res.status(500).json({ message: "Logout failed" });
      }
      // Clear the session cookie
      res.clearCookie('connect.sid');
      res.json({ message: "Logged out successfully" });
    });
  });

  // Get current user
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      res.json(req.user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ===== ADMIN ROUTES =====
  
  // Get all users (admin only)
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Create user (admin only)
  app.post("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userData = createUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }
      
      // Hash password
      const hashedPassword = await hashPassword(userData.password);
      
      // Create user
      const user = await storage.createUser({
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role || UserRole.USER,
        isActive: true,
      });
      
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Update user (admin only)
  app.put("/api/admin/users/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates: any = {};
      
      if (req.body.email) updates.email = req.body.email;
      if (req.body.firstName) updates.firstName = req.body.firstName;
      if (req.body.lastName) updates.lastName = req.body.lastName;
      if (req.body.role) updates.role = req.body.role;
      if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;
      
      // Hash password if provided
      if (req.body.password) {
        updates.password = await hashPassword(req.body.password);
      }
      
      const user = await storage.updateUser(id, updates);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/admin/users/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Prevent deleting yourself
      if (id === req.user.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      await storage.deleteUser(id);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // ===== OWNER ROUTES =====
  
  app.get("/api/owners", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Parse query parameters for search and filters
      const filters: any = {};
      
      if (req.query.search) {
        filters.search = req.query.search as string;
      }
      
      if (req.query.stages) {
        filters.stages = Array.isArray(req.query.stages) 
          ? req.query.stages 
          : [req.query.stages];
      }
      
      if (req.query.leadSources) {
        filters.leadSources = Array.isArray(req.query.leadSources) 
          ? req.query.leadSources 
          : [req.query.leadSources];
      }
      
      if (req.query.tags) {
        filters.tags = Array.isArray(req.query.tags) 
          ? req.query.tags 
          : [req.query.tags];
      }
      
      if (req.query.districts) {
        filters.districts = Array.isArray(req.query.districts) 
          ? req.query.districts 
          : [req.query.districts];
      }
      
      if (req.query.seniorLiving === 'true') {
        filters.seniorLiving = true;
      }
      
      const owners = await storage.getOwners(userId, filters);
      res.json(owners);
    } catch (error) {
      console.error("Error fetching owners:", error);
      res.status(500).json({ message: "Failed to fetch owners" });
    }
  });

  app.get("/api/owners/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const owner = await storage.getOwnerById(id, userId);
      
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      res.json(owner);
    } catch (error) {
      console.error("Error fetching owner:", error);
      res.status(500).json({ message: "Failed to fetch owner" });
    }
  });

  app.post("/api/owners", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Validate request body
      const validatedData = insertOwnerSchema.parse(req.body);
      
      const owner = await storage.createOwner(validatedData, userId);
      res.status(201).json(owner);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating owner:", error);
      res.status(500).json({ message: "Failed to create owner" });
    }
  });

  app.put("/api/owners/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      
      // Validate request body
      const validatedData = updateOwnerSchema.parse(req.body);
      
      const owner = await storage.updateOwner(id, validatedData, userId);
      
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      res.json(owner);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating owner:", error);
      res.status(500).json({ message: "Failed to update owner" });
    }
  });

  // Get unique districts for filtering
  app.get("/api/owners/districts/unique", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const districts = await storage.getUniqueDistricts(userId);
      res.json(districts);
    } catch (error) {
      console.error("Error fetching districts:", error);
      res.status(500).json({ message: "Failed to fetch districts" });
    }
  });

  // ===== ANALYTICS ROUTES =====
  
  app.get("/api/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const analytics = await storage.getAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // ===== TASK ROUTES =====
  
  app.post("/api/tasks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      // Validate request body
      const validatedData = insertTaskSchema.parse(req.body);
      
      // Verify the owner belongs to the user
      const owner = await storage.getOwnerById(validatedData.ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      const task = await storage.createTask(validatedData);
      res.status(201).json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating task:", error);
      res.status(500).json({ message: "Failed to create task" });
    }
  });

  app.put("/api/tasks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Validate request body
      const validatedData = updateTaskSchema.parse(req.body);
      
      const task = await storage.updateTask(id, validatedData);
      
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }
      
      res.json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating task:", error);
      res.status(500).json({ message: "Failed to update task" });
    }
  });

  // ===== NOTE ROUTES =====
  
  app.get("/api/owners/:ownerId/notes", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId } = req.params;
      const userId = req.user.id;
      
      // Verify the owner belongs to the user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      const notes = await storage.getNotesByOwnerId(ownerId);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching notes:", error);
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  app.post("/api/owners/:ownerId/notes", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId } = req.params;
      const userId = req.user.id;
      
      // Verify the owner belongs to the user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      // Validate request body (content and optional isPinned)
      const validatedData = insertNoteSchema.omit({ ownerId: true }).parse(req.body);
      
      const note = await storage.createNote({ ...validatedData, ownerId }, userId);
      res.status(201).json(note);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating note:", error);
      res.status(500).json({ message: "Failed to create note" });
    }
  });

  app.put("/api/notes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      // Validate request body
      const validatedData = updateNoteSchema.parse(req.body);
      
      const note = await storage.updateNote(id, validatedData, userId);
      
      if (!note) {
        return res.status(404).json({ message: "Note not found or you don't have permission" });
      }
      
      res.json(note);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating note:", error);
      res.status(500).json({ message: "Failed to update note" });
    }
  });

  app.delete("/api/notes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      
      await storage.deleteNote(id, userId);
      res.json({ message: "Note deleted successfully" });
    } catch (error) {
      console.error("Error deleting note:", error);
      res.status(500).json({ message: "Failed to delete note" });
    }
  });

  // Users list route (for team management)
  app.get("/api/users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Only admins can list users
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can list users" });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Team routes
  app.get("/api/teams", isAuthenticated, async (req: any, res) => {
    try {
      const teams = await storage.getAllTeams();
      res.json(teams);
    } catch (error) {
      console.error("Error fetching teams:", error);
      res.status(500).json({ message: "Failed to fetch teams" });
    }
  });

  app.get("/api/teams/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const team = await storage.getTeamById(id);
      
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }
      
      res.json(team);
    } catch (error) {
      console.error("Error fetching team:", error);
      res.status(500).json({ message: "Failed to fetch team" });
    }
  });

  app.post("/api/teams", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Only admins can create teams
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can create teams" });
      }
      
      const validatedData = insertTeamSchema.parse(req.body);
      const team = await storage.createTeam(validatedData);
      res.status(201).json(team);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error creating team:", error);
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.put("/api/teams/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Only admins can update teams
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can update teams" });
      }
      
      const validatedData = updateTeamSchema.parse(req.body);
      const team = await storage.updateTeam(id, validatedData);
      
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }
      
      res.json(team);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      }
      console.error("Error updating team:", error);
      res.status(500).json({ message: "Failed to update team" });
    }
  });

  app.delete("/api/teams/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      // Only admins can delete teams
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can delete teams" });
      }
      
      await storage.deleteTeam(id);
      res.json({ message: "Team deleted successfully" });
    } catch (error) {
      console.error("Error deleting team:", error);
      res.status(500).json({ message: "Failed to delete team" });
    }
  });

  // User-Team routes
  app.post("/api/teams/:teamId/members", isAuthenticated, async (req: any, res) => {
    try {
      const { teamId } = req.params;
      const { userId: memberUserId } = req.body;
      const currentUserId = req.user.id;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only admins can add members to teams
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can add team members" });
      }
      
      const userTeam = await storage.addUserToTeam(memberUserId, teamId);
      res.status(201).json(userTeam);
    } catch (error) {
      console.error("Error adding user to team:", error);
      res.status(500).json({ message: "Failed to add user to team" });
    }
  });

  app.delete("/api/teams/:teamId/members/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const { teamId, userId: memberUserId } = req.params;
      const currentUserId = req.user.id;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only admins can remove members from teams
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can remove team members" });
      }
      
      await storage.removeUserFromTeam(memberUserId, teamId);
      res.json({ message: "User removed from team successfully" });
    } catch (error) {
      console.error("Error removing user from team:", error);
      res.status(500).json({ message: "Failed to remove user from team" });
    }
  });

  app.get("/api/teams/:teamId/members", isAuthenticated, async (req: any, res) => {
    try {
      const { teamId } = req.params;
      const members = await storage.getTeamMembers(teamId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching team members:", error);
      res.status(500).json({ message: "Failed to fetch team members" });
    }
  });

  // Owner assignment route
  app.put("/api/owners/:id/assign", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { assignedUserId } = req.body;
      const userId = req.user.id;
      
      const owner = await storage.assignOwner(id, assignedUserId, userId);
      
      if (!owner) {
        return res.status(404).json({ message: "Owner not found or you don't have permission" });
      }
      
      // Log activity
      await storage.logActivity({
        userId,
        ownerId: id,
        action: "assigned",
        details: JSON.stringify({ assignedUserId }),
      });
      
      res.json(owner);
    } catch (error) {
      console.error("Error assigning owner:", error);
      res.status(500).json({ message: "Failed to assign owner" });
    }
  });

  // Activity log routes
  app.get("/api/owners/:ownerId/activities", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId } = req.params;
      const userId = req.user.id;
      
      // Verify the owner belongs to the user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      const activities = await storage.getActivitiesByOwner(ownerId);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  app.get("/api/activities/recent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const activities = await storage.getRecentActivities(userId);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  // Tag routes
  app.get("/api/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const tags = await storage.getTags(userId);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ message: "Failed to fetch tags" });
    }
  });

  app.post("/api/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const validatedData = insertTagSchema.parse(req.body);
      const tag = await storage.createTag(validatedData, userId);
      res.status(201).json(tag);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid tag data", errors: error.errors });
      }
      console.error("Error creating tag:", error);
      res.status(500).json({ message: "Failed to create tag" });
    }
  });

  app.put("/api/tags/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const validatedData = updateTagSchema.parse(req.body);
      const tag = await storage.updateTag(id, validatedData, userId);
      
      if (!tag) {
        return res.status(404).json({ message: "Tag not found" });
      }
      
      res.json(tag);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid tag data", errors: error.errors });
      }
      console.error("Error updating tag:", error);
      res.status(500).json({ message: "Failed to update tag" });
    }
  });

  app.delete("/api/tags/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      await storage.deleteTag(id, userId);
      res.json({ message: "Tag deleted successfully" });
    } catch (error) {
      console.error("Error deleting tag:", error);
      res.status(500).json({ message: "Failed to delete tag" });
    }
  });

  // Owner-Tag routes
  app.get("/api/owners/:ownerId/tags", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId } = req.params;
      const userId = req.user.id;
      
      // Verify owner belongs to user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      const tags = await storage.getOwnerTags(ownerId);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching owner tags:", error);
      res.status(500).json({ message: "Failed to fetch owner tags" });
    }
  });

  app.post("/api/owners/:ownerId/tags", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId } = req.params;
      const { tagId } = req.body;
      const userId = req.user.id;
      
      // Verify owner belongs to user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      // Verify tag belongs to user
      const tag = await storage.getTagById(tagId, userId);
      if (!tag) {
        return res.status(404).json({ message: "Tag not found or you don't have permission" });
      }
      
      const ownerTag = await storage.addTagToOwner(ownerId, tagId);
      res.status(201).json(ownerTag);
    } catch (error) {
      console.error("Error adding tag to owner:", error);
      res.status(500).json({ message: "Failed to add tag to owner" });
    }
  });

  app.delete("/api/owners/:ownerId/tags/:tagId", isAuthenticated, async (req: any, res) => {
    try {
      const { ownerId, tagId } = req.params;
      const userId = req.user.id;
      
      // Verify owner belongs to user
      const owner = await storage.getOwnerById(ownerId, userId);
      if (!owner) {
        return res.status(404).json({ message: "Owner not found" });
      }
      
      // Verify tag belongs to user
      const tag = await storage.getTagById(tagId, userId);
      if (!tag) {
        return res.status(404).json({ message: "Tag not found or you don't have permission" });
      }
      
      await storage.removeTagFromOwner(ownerId, tagId);
      res.json({ message: "Tag removed from owner successfully" });
    } catch (error) {
      console.error("Error removing tag from owner:", error);
      res.status(500).json({ message: "Failed to remove tag from owner" });
    }
  });

  // Tag analytics route
  app.get("/api/tags/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const analytics = await storage.getTagAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching tag analytics:", error);
      res.status(500).json({ message: "Failed to fetch tag analytics" });
    }
  });

  return createServer(app);
}
