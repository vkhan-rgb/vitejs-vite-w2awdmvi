import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for email/password authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").notNull().unique(),
  password: varchar("password").notNull(), // bcrypt hashed password
  firstName: varchar("first_name").default(""),
  lastName: varchar("last_name").default(""),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("user"), // user, admin
  // Subscription fields
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionStatus: varchar("subscription_status").default("free"), // free, active, canceled, past_due
  subscriptionPlan: varchar("subscription_plan").default("free"), // free, basic, pro, enterprise
  qrCodeLimit: integer("qr_code_limit").default(10), // Free users get 10 QR codes
  qrCodesUsed: integer("qr_codes_used").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activation codes table for subscription management
export const activationCodes = pgTable("activation_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(), // Unique activation code
  email: varchar("email").notNull(), // Email to send the code to
  subscriptionPlan: varchar("subscription_plan").notNull(), // basic, pro, enterprise
  qrCodeLimit: integer("qr_code_limit").notNull(),
  durationDays: integer("duration_days").notNull(), // How many days the subscription lasts
  isUsed: boolean("is_used").default(false),
  usedBy: varchar("used_by").references(() => users.id),
  usedAt: timestamp("used_at"),
  createdBy: varchar("created_by").notNull().references(() => users.id), // Admin who created the code
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(), // When the activation code expires
});

// QR Codes table
export const qrCodes = pgTable("qr_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  destinationUrl: text("destination_url").notNull(), // The current destination URL
  shortCode: varchar("short_code").notNull().unique(), // Unique short code for redirects
  redirectUrl: text("redirect_url").notNull(), // Full URL for QR code (protocol://host/r/shortCode)
  qrCodeImage: text("qr_code_image").notNull(), // Base64 data URL of the QR code image
  isActive: boolean("is_active").default(true),
  scanCount: integer("scan_count").default(0),
  lastScannedAt: timestamp("last_scanned_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// QR Code scan analytics table for future implementation
export const qrCodeScans = pgTable("qr_code_scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  qrCodeId: varchar("qr_code_id").notNull().references(() => qrCodes.id, { onDelete: "cascade" }),
  scannedAt: timestamp("scanned_at").defaultNow(),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  referer: varchar("referer"),
  country: varchar("country"),
  city: varchar("city"),
  device: varchar("device"),
  browser: varchar("browser"),
});

export type UpsertUser = typeof users.$inferInsert;
export type CreateUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type QRCode = typeof qrCodes.$inferSelect;
export type InsertQRCode = typeof qrCodes.$inferInsert;
export type QRCodeScan = typeof qrCodeScans.$inferSelect;
export type InsertQRCodeScan = typeof qrCodeScans.$inferInsert;
export type ActivationCode = typeof activationCodes.$inferSelect;
export type InsertActivationCode = typeof activationCodes.$inferInsert;

// Insert schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Registration schema with password confirmation
export const registerUserSchema = insertUserSchema.extend({
  confirmPassword: z.string().min(6, "Password must be at least 6 characters"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Login schema
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type RegisterUser = z.infer<typeof registerUserSchema>;

// QR Code insert schema for validation
export const insertQRCodeSchema = createInsertSchema(qrCodes).omit({
  id: true,
  userId: true,
  shortCode: true,
  redirectUrl: true,
  qrCodeImage: true,
  scanCount: true,
  lastScannedAt: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  destinationUrl: z.string().url("Please enter a valid URL"),
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
});

export type CreateQRCode = z.infer<typeof insertQRCodeSchema>;
export type LoginUser = z.infer<typeof loginSchema>;

// Admin schemas for activation codes
export const createActivationCodeSchema = z.object({
  email: z.string().email("Invalid email address"),
  subscriptionPlan: z.enum(["basic", "pro", "enterprise"]),
  qrCodeLimit: z.number().min(1).max(10000),
  durationDays: z.number().min(1).max(3650), // Up to 10 years
});

export const activateCodeSchema = z.object({
  code: z.string().min(8, "Code must be at least 8 characters"),
});

export type CreateActivationCode = z.infer<typeof createActivationCodeSchema>;
export type ActivateCode = z.infer<typeof activateCodeSchema>;
