import type { Express } from "express";
import { createServer, type Server } from "http";
import QRCode from "qrcode";
import { nanoid } from "nanoid";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin } from "./auth";
import { insertQRCodeSchema, createActivationCodeSchema, activateCodeSchema } from "@shared/schema";
import { ZodError } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware and routes
  setupAuth(app);

  // QR Code routes
  app.get('/api/qr-codes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.userId;
      const qrCodes = await storage.getUserQRCodes(userId);
      res.json(qrCodes);
    } catch (error) {
      console.error("Error fetching QR codes:", error);
      res.status(500).json({ message: "Failed to fetch QR codes" });
    }
  });

  // Analytics endpoint
  app.get('/api/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.userId;
      const analytics = await storage.getUserAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // QR Code routes
  app.post("/api/qr-codes", isAuthenticated, async (req: any, res) => {
    try {
      const validation = insertQRCodeSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.errors 
        });
      }

      const userId = req.session.userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check QR code limit
      const userQRCodes = await storage.getUserQRCodes(userId);
      if (userQRCodes.length >= (user.qrCodeLimit || 10)) {
        return res.status(403).json({ 
          message: "QR code limit exceeded. Upgrade your plan to create more QR codes." 
        });
      }

      const shortCode = nanoid(8);
      const qrData = {
        ...validation.data,
        userId,
        shortCode,
        redirectUrl: `${req.protocol}://${req.get('host')}/r/${shortCode}`,
      };

      // Generate QR code image
      const qrCodeDataURL = await QRCode.toDataURL(qrData.redirectUrl, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      const qrCode = await storage.createQRCode({
        ...qrData,
        qrCodeImage: qrCodeDataURL
      });

      res.status(201).json(qrCode);
    } catch (error) {
      console.error("Error creating QR code:", error);
      res.status(500).json({ message: "Failed to create QR code" });
    }
  });

  app.get("/api/qr-codes", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const qrCodes = await storage.getUserQRCodes(userId);
      res.json(qrCodes);
    } catch (error) {
      console.error("Error fetching QR codes:", error);
      res.status(500).json({ message: "Failed to fetch QR codes" });
    }
  });

  app.get("/api/qr-codes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const qrCode = await storage.getQRCode(req.params.id);
      
      if (!qrCode || qrCode.userId !== userId) {
        return res.status(404).json({ message: "QR code not found" });
      }
      
      res.json(qrCode);
    } catch (error) {
      console.error("Error fetching QR code:", error);
      res.status(500).json({ message: "Failed to fetch QR code" });
    }
  });

  app.put("/api/qr-codes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const qrCode = await storage.getQRCode(req.params.id);
      
      if (!qrCode || qrCode.userId !== userId) {
        return res.status(404).json({ message: "QR code not found" });
      }

      const validation = insertQRCodeSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.errors 
        });
      }

      const updatedQRCode = await storage.updateQRCode(req.params.id, validation.data);
      res.json(updatedQRCode);
    } catch (error) {
      console.error("Error updating QR code:", error);
      res.status(500).json({ message: "Failed to update QR code" });
    }
  });

  app.delete("/api/qr-codes/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const qrCode = await storage.getQRCode(req.params.id);
      
      if (!qrCode || qrCode.userId !== userId) {
        return res.status(404).json({ message: "QR code not found" });
      }

      await storage.deleteQRCode(req.params.id);
      res.json({ message: "QR code deleted successfully" });
    } catch (error) {
      console.error("Error deleting QR code:", error);
      res.status(500).json({ message: "Failed to delete QR code" });
    }
  });

  // QR Code redirect endpoint
  app.get("/r/:shortCode", async (req, res) => {
    try {
      const qrCode = await storage.getQRCodeByShortCode(req.params.shortCode);
      
      if (!qrCode || !qrCode.isActive) {
        return res.status(404).send("QR code not found or inactive");
      }

      // Track scan
      await storage.trackQRCodeScan(qrCode.id, {
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || '',
        timestamp: new Date()
      });

      res.redirect(qrCode.destinationUrl);
    } catch (error) {
      console.error("Error redirecting QR code:", error);
      res.status(500).send("Error processing QR code");
    }
  });

  // ========== ADMIN ROUTES ==========
  
  // Get all users (admin only)
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      // Remove passwords from response
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Update user role (admin only)
  app.put("/api/admin/users/:id/role", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { role } = req.body;
      if (!role || !["user", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Must be 'user' or 'admin'" });
      }

      const updatedUser = await storage.updateUserRole(req.params.id, role);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, ...safeUser } = updatedUser;
      res.json(safeUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // Deactivate user (admin only)
  app.put("/api/admin/users/:id/deactivate", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const updatedUser = await storage.deactivateUser(req.params.id);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, ...safeUser } = updatedUser;
      res.json(safeUser);
    } catch (error) {
      console.error("Error deactivating user:", error);
      res.status(500).json({ message: "Failed to deactivate user" });
    }
  });

  // Create activation code (admin only)
  app.post("/api/admin/activation-codes", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const validation = createActivationCodeSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.errors 
        });
      }

      const activationCode = await storage.createActivationCode(req.userId, validation.data);
      res.status(201).json(activationCode);
    } catch (error) {
      console.error("Error creating activation code:", error);
      res.status(500).json({ message: "Failed to create activation code" });
    }
  });

  // Get all activation codes (admin only)
  app.get("/api/admin/activation-codes", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const codes = await storage.getActivationCodes();
      res.json(codes);
    } catch (error) {
      console.error("Error fetching activation codes:", error);
      res.status(500).json({ message: "Failed to fetch activation codes" });
    }
  });

  // ========== USER ACTIVATION ROUTES ==========
  
  // Activate subscription code
  app.post("/api/activation/activate", isAuthenticated, async (req: any, res) => {
    try {
      const validation = activateCodeSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.errors 
        });
      }

      const activationCode = await storage.useActivationCode(validation.data.code, req.userId);
      if (!activationCode) {
        return res.status(400).json({ 
          message: "Invalid, expired, or already used activation code" 
        });
      }

      // Get updated user data
      const user = await storage.getUser(req.userId);
      const { password, ...safeUser } = user!;
      
      res.json({
        message: "Subscription activated successfully",
        user: safeUser,
        activationCode: {
          subscriptionPlan: activationCode.subscriptionPlan,
          qrCodeLimit: activationCode.qrCodeLimit,
          durationDays: activationCode.durationDays
        }
      });
    } catch (error) {
      console.error("Error activating code:", error);
      res.status(500).json({ message: "Failed to activate code" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
