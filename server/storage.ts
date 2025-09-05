import {
  users,
  qrCodes,
  qrCodeScans,
  activationCodes,
  type User,
  type UpsertUser,
  type CreateUser,
  type QRCode,
  type InsertQRCode,
  type QRCodeScan,
  type InsertQRCodeScan,
  type ActivationCode,
  type InsertActivationCode,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, sql } from "drizzle-orm";
import { nanoid } from "nanoid";

// Interface for storage operations
export interface IStorage {
  // User operations for email/password auth
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: CreateUser): Promise<User>;
  
  // QR Code operations
  getUserQRCodes(userId: string): Promise<QRCode[]>;
  createQRCode(qrCode: InsertQRCode): Promise<QRCode>;
  updateQRCode(id: string, updates: Partial<QRCode>): Promise<QRCode | undefined>;
  deleteQRCode(id: string): Promise<boolean>;
  getQRCode(id: string): Promise<QRCode | undefined>;
  getQRCodeByData(qrCodeData: string): Promise<QRCode | undefined>;
  getQRCodeByShortCode(shortCode: string): Promise<QRCode | undefined>;
  trackQRCodeScan(qrCodeId: string, scanData: { ipAddress: string; userAgent: string; timestamp: Date }): Promise<QRCodeScan>;
  
  // Analytics operations
  recordScan(scan: InsertQRCodeScan): Promise<QRCodeScan>;
  getQRCodeScans(qrCodeId: string): Promise<QRCodeScan[]>;
  getUserAnalytics(userId: string): Promise<{
    totalQRCodes: number;
    totalScans: number;
    remainingCredits: number;
  }>;
  
  // Subscription operations
  updateUserSubscription(userId: string, updates: {
    subscriptionStatus?: string;
    subscriptionPlan?: string;
    qrCodeLimit?: number;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }): Promise<User | undefined>;

  // Admin operations
  createActivationCode(adminId: string, codeData: {
    email: string;
    subscriptionPlan: string;
    qrCodeLimit: number;
    durationDays: number;
  }): Promise<ActivationCode>;
  
  getActivationCodes(): Promise<ActivationCode[]>;
  useActivationCode(code: string, userId: string): Promise<ActivationCode | null>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: string): Promise<User | undefined>;
  deactivateUser(userId: string): Promise<User | undefined>;
}

// In-memory storage implementation for development
export class MemoryStorage implements IStorage {
  private users: User[] = [];
  private qrCodes: QRCode[] = [];
  private qrCodeScans: QRCodeScan[] = [];
  private activationCodes: ActivationCode[] = [];

  // User operations for email/password auth
  async getUser(id: string): Promise<User | undefined> {
    return this.users.find(user => user.id === id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.users.find(user => user.email === email);
  }

  async createUser(userData: CreateUser): Promise<User> {
    const user: User = {
      id: nanoid(),
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName || "",
      lastName: userData.lastName || "",
      profileImageUrl: userData.profileImageUrl || null,
      role: userData.role || "user",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      subscriptionStatus: "free",
      subscriptionPlan: "free",
      qrCodeLimit: 10,
      qrCodesUsed: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  // QR Code operations
  async getUserQRCodes(userId: string): Promise<QRCode[]> {
    return this.qrCodes
      .filter(qr => qr.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createQRCode(qrCodeData: InsertQRCode): Promise<QRCode> {
    const qrCode: QRCode = {
      id: nanoid(),
      userId: qrCodeData.userId,
      name: qrCodeData.name,
      destinationUrl: qrCodeData.destinationUrl,
      shortCode: qrCodeData.shortCode,
      redirectUrl: qrCodeData.redirectUrl,
      qrCodeImage: qrCodeData.qrCodeImage,
      isActive: true,
      scanCount: 0,
      lastScannedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.qrCodes.push(qrCode);
    
    // Update user's QR codes used count
    const user = this.users.find(u => u.id === qrCodeData.userId);
    if (user) {
      user.qrCodesUsed = (user.qrCodesUsed || 0) + 1;
      user.updatedAt = new Date();
    }
    
    return qrCode;
  }

  async updateQRCode(id: string, updates: Partial<QRCode>): Promise<QRCode | undefined> {
    const qrCodeIndex = this.qrCodes.findIndex(qr => qr.id === id);
    if (qrCodeIndex === -1) return undefined;
    
    this.qrCodes[qrCodeIndex] = { 
      ...this.qrCodes[qrCodeIndex], 
      ...updates, 
      updatedAt: new Date() 
    };
    return this.qrCodes[qrCodeIndex];
  }

  async deleteQRCode(id: string): Promise<boolean> {
    const qrCodeIndex = this.qrCodes.findIndex(qr => qr.id === id);
    if (qrCodeIndex === -1) return false;

    const qrCode = this.qrCodes[qrCodeIndex];
    this.qrCodes.splice(qrCodeIndex, 1);
    
    // Update user's QR codes used count
    const user = this.users.find(u => u.id === qrCode.userId);
    if (user && (user.qrCodesUsed || 0) > 0) {
      user.qrCodesUsed = (user.qrCodesUsed || 0) - 1;
      user.updatedAt = new Date();
    }
    
    return true;
  }

  async getQRCode(id: string): Promise<QRCode | undefined> {
    return this.qrCodes.find(qr => qr.id === id);
  }

  async getQRCodeByData(destinationUrl: string): Promise<QRCode | undefined> {
    return this.qrCodes.find(qr => qr.destinationUrl === destinationUrl);
  }

  async getQRCodeByShortCode(shortCode: string): Promise<QRCode | undefined> {
    return this.qrCodes.find(qr => qr.shortCode === shortCode);
  }

  async trackQRCodeScan(qrCodeId: string, scanData: { ipAddress: string; userAgent: string; timestamp: Date }): Promise<QRCodeScan> {
    const scan: QRCodeScan = {
      id: nanoid(),
      qrCodeId,
      scannedAt: scanData.timestamp,
      ipAddress: scanData.ipAddress,
      userAgent: scanData.userAgent,
      referer: null,
      country: null,
      city: null,
      device: null,
      browser: null,
    };
    this.qrCodeScans.push(scan);
    
    // Update QR code scan count and last scanned timestamp
    const qrCode = this.qrCodes.find(qr => qr.id === qrCodeId);
    if (qrCode) {
      qrCode.scanCount = (qrCode.scanCount || 0) + 1;
      qrCode.lastScannedAt = scanData.timestamp;
      qrCode.updatedAt = new Date();
    }
    
    return scan;
  }

  // Analytics operations
  async recordScan(scanData: InsertQRCodeScan): Promise<QRCodeScan> {
    const scan: QRCodeScan = {
      id: nanoid(),
      qrCodeId: scanData.qrCodeId,
      scannedAt: new Date(),
      ipAddress: scanData.ipAddress || null,
      userAgent: scanData.userAgent || null,
      referer: scanData.referer || null,
      country: scanData.country || null,
      city: scanData.city || null,
      device: scanData.device || null,
      browser: scanData.browser || null,
    };
    this.qrCodeScans.push(scan);
    
    // Update QR code scan count and last scanned timestamp
    const qrCode = this.qrCodes.find(qr => qr.id === scanData.qrCodeId);
    if (qrCode) {
      qrCode.scanCount = (qrCode.scanCount || 0) + 1;
      qrCode.lastScannedAt = new Date();
      qrCode.updatedAt = new Date();
    }
    
    return scan;
  }

  async getQRCodeScans(qrCodeId: string): Promise<QRCodeScan[]> {
    return this.qrCodeScans
      .filter(scan => scan.qrCodeId === qrCodeId)
      .sort((a, b) => (b.scannedAt?.getTime() || 0) - (a.scannedAt?.getTime() || 0));
  }

  async getUserAnalytics(userId: string): Promise<{
    totalQRCodes: number;
    totalScans: number;
    remainingCredits: number;
  }> {
    const user = await this.getUser(userId);
    if (!user) {
      return { totalQRCodes: 0, totalScans: 0, remainingCredits: 0 };
    }

    const userQRCodes = await this.getUserQRCodes(userId);
    const totalScans = userQRCodes.reduce((sum, qr) => sum + (qr.scanCount || 0), 0);
    
    return {
      totalQRCodes: userQRCodes.length,
      totalScans,
      remainingCredits: (user.qrCodeLimit || 10) - (user.qrCodesUsed || 0),
    };
  }

  // Subscription operations
  async updateUserSubscription(userId: string, updates: {
    subscriptionStatus?: string;
    subscriptionPlan?: string;
    qrCodeLimit?: number;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }): Promise<User | undefined> {
    const user = this.users.find(u => u.id === userId);
    if (!user) return undefined;
    
    Object.assign(user, updates, { updatedAt: new Date() });
    return user;
  }

  // Admin operations
  async createActivationCode(adminId: string, codeData: {
    email: string;
    subscriptionPlan: string;
    qrCodeLimit: number;
    durationDays: number;
  }): Promise<ActivationCode> {
    const [newCode] = await db
      .insert(activationCodes)
      .values({
        code: nanoid(16).toUpperCase(),
        email: codeData.email,
        subscriptionPlan: codeData.subscriptionPlan,
        qrCodeLimit: codeData.qrCodeLimit,
        durationDays: codeData.durationDays,
        createdBy: adminId,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      })
      .returning();
    
    return newCode;
  }
  
  async getActivationCodes(): Promise<ActivationCode[]> {
    return await db
      .select()
      .from(activationCodes)
      .orderBy(desc(activationCodes.createdAt));
  }

  async useActivationCode(code: string, userId: string): Promise<ActivationCode | null> {
    const [activationCode] = await db
      .select()
      .from(activationCodes)
      .where(
        sql`${activationCodes.code} = ${code} 
        AND ${activationCodes.isUsed} = false 
        AND ${activationCodes.expiresAt} > NOW()`
      );
    
    if (!activationCode) return null;
    
    // Mark code as used
    await db
      .update(activationCodes)
      .set({
        isUsed: true,
        usedBy: userId,
        usedAt: new Date()
      })
      .where(eq(activationCodes.id, activationCode.id));
    
    // Update user subscription
    await db
      .update(users)
      .set({
        subscriptionPlan: activationCode.subscriptionPlan,
        subscriptionStatus: "active",
        qrCodeLimit: activationCode.qrCodeLimit,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
    
    return activationCode;
  }

  async getAllUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, role: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser || undefined;
  }

  async deactivateUser(userId: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser || undefined;
  }
}

export class DatabaseStorage implements IStorage {
  // User operations for email/password auth
  async getUser(id: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.id, id));
      return result?.[0] || undefined;
    } catch (error) {
      console.error("Error getting user:", error);
      return undefined;
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.email, email));
      return result?.[0] || undefined;
    } catch (error) {
      console.error("Error getting user by email:", error);
      return undefined;
    }
  }

  async createUser(userData: CreateUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  // QR Code operations
  async getUserQRCodes(userId: string): Promise<QRCode[]> {
    return await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.userId, userId))
      .orderBy(desc(qrCodes.createdAt));
  }

  async createQRCode(qrCode: InsertQRCode): Promise<QRCode> {
    const [newQRCode] = await db
      .insert(qrCodes)
      .values(qrCode)
      .returning();
    
    // Update user's QR codes used count
    await db
      .update(users)
      .set({ 
        qrCodesUsed: sql`${users.qrCodesUsed} + 1`,
        updatedAt: new Date()
      })
      .where(eq(users.id, qrCode.userId));
    
    return newQRCode;
  }

  async updateQRCode(id: string, updates: Partial<QRCode>): Promise<QRCode | undefined> {
    const [updatedQRCode] = await db
      .update(qrCodes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(qrCodes.id, id))
      .returning();
    
    return updatedQRCode || undefined;
  }

  async deleteQRCode(id: string): Promise<boolean> {
    const qrCode = await this.getQRCode(id);
    if (!qrCode) return false;

    await db.delete(qrCodes).where(eq(qrCodes.id, id));
    
    // Update user's QR codes used count
    await db
      .update(users)
      .set({ 
        qrCodesUsed: sql`${users.qrCodesUsed} - 1`,
        updatedAt: new Date()
      })
      .where(eq(users.id, qrCode.userId));
    
    return true;
  }

  async getQRCode(id: string): Promise<QRCode | undefined> {
    const [qrCode] = await db.select().from(qrCodes).where(eq(qrCodes.id, id));
    return qrCode || undefined;
  }

  async getQRCodeByData(destinationUrl: string): Promise<QRCode | undefined> {
    const [qrCode] = await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.destinationUrl, destinationUrl));
    return qrCode || undefined;
  }

  async getQRCodeByShortCode(shortCode: string): Promise<QRCode | undefined> {
    const [qrCode] = await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.shortCode, shortCode));
    return qrCode || undefined;
  }

  async trackQRCodeScan(qrCodeId: string, scanData: { ipAddress: string; userAgent: string; timestamp: Date }): Promise<QRCodeScan> {
    const [newScan] = await db
      .insert(qrCodeScans)
      .values({
        qrCodeId,
        ipAddress: scanData.ipAddress,
        userAgent: scanData.userAgent,
        scannedAt: scanData.timestamp
      })
      .returning();
    
    // Update QR code scan count and last scanned timestamp
    await db
      .update(qrCodes)
      .set({ 
        scanCount: sql`${qrCodes.scanCount} + 1`,
        lastScannedAt: scanData.timestamp,
        updatedAt: new Date()
      })
      .where(eq(qrCodes.id, qrCodeId));
    
    return newScan;
  }

  // Analytics operations
  async recordScan(scan: InsertQRCodeScan): Promise<QRCodeScan> {
    const [newScan] = await db
      .insert(qrCodeScans)
      .values(scan)
      .returning();
    
    // Update QR code scan count and last scanned timestamp
    await db
      .update(qrCodes)
      .set({ 
        scanCount: sql`${qrCodes.scanCount} + 1`,
        lastScannedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(qrCodes.id, scan.qrCodeId));
    
    return newScan;
  }

  async getQRCodeScans(qrCodeId: string): Promise<QRCodeScan[]> {
    return await db
      .select()
      .from(qrCodeScans)
      .where(eq(qrCodeScans.qrCodeId, qrCodeId))
      .orderBy(desc(qrCodeScans.scannedAt));
  }

  async getUserAnalytics(userId: string): Promise<{
    totalQRCodes: number;
    totalScans: number;
    remainingCredits: number;
  }> {
    const user = await this.getUser(userId);
    if (!user) {
      return { totalQRCodes: 0, totalScans: 0, remainingCredits: 0 };
    }

    const userQRCodes = await this.getUserQRCodes(userId);
    const totalScans = userQRCodes.reduce((sum, qr) => sum + (qr.scanCount || 0), 0);
    
    return {
      totalQRCodes: userQRCodes.length,
      totalScans,
      remainingCredits: (user.qrCodeLimit || 10) - (user.qrCodesUsed || 0),
    };
  }

  // Subscription operations
  async updateUserSubscription(userId: string, updates: {
    subscriptionStatus?: string;
    subscriptionPlan?: string;
    qrCodeLimit?: number;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser || undefined;
  }

  // Admin operations
  async createActivationCode(adminId: string, codeData: {
    email: string;
    subscriptionPlan: string;
    qrCodeLimit: number;
    durationDays: number;
  }): Promise<ActivationCode> {
    const code = nanoid(16).toUpperCase();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + codeData.durationDays);

    const [newCode] = await db
      .insert(activationCodes)
      .values({
        code,
        email: codeData.email,
        subscriptionPlan: codeData.subscriptionPlan,
        qrCodeLimit: codeData.qrCodeLimit,
        durationDays: codeData.durationDays,
        createdBy: adminId,
        expiresAt,
      })
      .returning();

    return newCode;
  }

  async getActivationCodes(): Promise<ActivationCode[]> {
    return await db
      .select()
      .from(activationCodes)
      .orderBy(desc(activationCodes.createdAt));
  }

  async useActivationCode(code: string, userId: string): Promise<ActivationCode | null> {
    const [activationCode] = await db
      .select()
      .from(activationCodes)
      .where(eq(activationCodes.code, code));

    if (!activationCode || activationCode.isUsed || new Date() > new Date(activationCode.expiresAt)) {
      return null;
    }

    // Update the activation code as used
    const [updatedCode] = await db
      .update(activationCodes)
      .set({
        isUsed: true,
        usedBy: userId,
        usedAt: new Date(),
      })
      .where(eq(activationCodes.id, activationCode.id))
      .returning();

    // Update user's subscription
    await this.updateUserSubscription(userId, {
      subscriptionStatus: 'active',
      subscriptionPlan: activationCode.subscriptionPlan,
      qrCodeLimit: activationCode.qrCodeLimit,
    });

    return updatedCode;
  }

  async getAllUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, role: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser || undefined;
  }

  async deactivateUser(userId: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    
    return updatedUser || undefined;
  }
}

// Use in-memory storage for development
export const storage = new DatabaseStorage();
