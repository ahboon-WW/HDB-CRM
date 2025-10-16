import { storage } from "./storage";
import { hashPassword } from "./auth";
import { UserRole } from "@shared/schema";

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL || "admin@hdb-crm.com";
    const password = process.env.ADMIN_PASSWORD || "admin123456";
    const firstName = process.env.ADMIN_FIRST_NAME || "Admin";
    const lastName = process.env.ADMIN_LAST_NAME || "User";

    // Check if admin already exists
    const existing = await storage.getUserByEmail(email);
    if (existing) {
      console.log("Admin user already exists with email:", email);
      return;
    }

    // Create admin user
    const hashedPassword = await hashPassword(password);
    const admin = await storage.createUser({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: UserRole.ADMIN,
      isActive: true,
    });

    console.log("✅ Admin user created successfully!");
    console.log("Email:", email);
    console.log("Password:", password);
    console.log("⚠️  Please change the password after first login!");
    
    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
}

createAdmin();
