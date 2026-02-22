import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";
import { insertUserSchema, insertStoreSchema, insertProductSchema } from "@shared/schema";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { getUserInfo } from "@replit/repl-auth";
import * as fs from "fs";
import * as path from "path";

const JWT_SECRET = process.env.JWT_SECRET || "khadamati_secret_2026";

function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.sendStatus(401);
  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    (req as any).user = user;
    next();
  });
}

function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (token) {
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (!err) (req as any).user = user;
    });
  }
  next();
}

function isAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (user?.role !== "admin") return res.sendStatus(403);
  next();
}

function omitPassword(u: any) {
  if (!u) return u;
  const { password, ...rest } = u;
  return rest;
}

export async function registerRoutes(app: Express): Promise<Server> {

  // ─── AUTH ────────────────────────────────────────────────
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) return res.status(400).json({ message: "البريد الإلكتروني مستخدم بالفعل" });
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await storage.createUser({ ...data, password: hashedPassword });
      const token = jwt.sign(omitPassword(user), JWT_SECRET, { expiresIn: "30d" });
      res.json({ token, user: omitPassword(user) });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await storage.getUserByEmail(email);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
      }
      if (user.status === "blocked") {
        return res.status(403).json({ message: "تم حظر حسابك. تواصل مع الإدارة" });
      }
      const token = jwt.sign(omitPassword(user), JWT_SECRET, { expiresIn: "30d" });
      res.json({ token, user: omitPassword(user) });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req, res) => {
    try {
      const user = await storage.getUser((req as any).user.id);
      if (!user) return res.sendStatus(404);
      res.json(omitPassword(user));
    } catch {
      res.sendStatus(500);
    }
  });

  app.get("/auth/replit", (req, res) => {
    const templatePath = path.resolve(process.cwd(), "server", "templates", "replit-auth.html");
    const html = fs.readFileSync(templatePath, "utf-8");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  app.get("/api/auth/replit-token", async (req, res) => {
    try {
      const replitUser = getUserInfo(req as any);
      if (!replitUser || !replitUser.id) {
        return res.status(401).json({ message: "Not authenticated with Replit" });
      }

      let user = await storage.getUserByReplitId(String(replitUser.id));

      if (!user) {
        const syntheticEmail = `replit_${replitUser.id}@replit.user`;
        const existingByEmail = await storage.getUserByEmail(syntheticEmail);
        if (existingByEmail) {
          user = existingByEmail;
          await storage.updateUser(user.id, { replitId: String(replitUser.id) } as any);
          user = { ...user, replitId: String(replitUser.id) };
        } else {
          const randomPassword = await bcrypt.hash(Math.random().toString(36) + Date.now(), 10);
          user = await storage.createUser({
            name: replitUser.name || "Replit User",
            email: syntheticEmail,
            password: randomPassword,
            role: "customer",
            replitId: String(replitUser.id),
          } as any);
        }
      }

      if (user.status === "blocked") {
        return res.status(403).json({ message: "تم حظر حسابك. تواصل مع الإدارة" });
      }

      const token = jwt.sign(omitPassword(user), JWT_SECRET, { expiresIn: "30d" });
      res.json({ token, user: omitPassword(user) });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ─── USERS (admin) ───────────────────────────────────────
  app.get("/api/users", authenticateToken, isAdmin, async (_req, res) => {
    const list = await storage.listUsers();
    res.json(list.map(omitPassword));
  });

  app.put("/api/users/:id", authenticateToken, async (req, res) => {
    try {
      const user = await storage.updateUser(String(String(req.params.id)), req.body);
      res.json(omitPassword(user));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put("/api/users/:id/block", authenticateToken, isAdmin, async (req, res) => {
    const user = await storage.updateUserStatus(String(String(req.params.id)), "blocked");
    res.json(omitPassword(user));
  });

  app.put("/api/users/:id/unblock", authenticateToken, isAdmin, async (req, res) => {
    const user = await storage.updateUserStatus(String(String(req.params.id)), "active");
    res.json(omitPassword(user));
  });

  // ─── STORES ──────────────────────────────────────────────
  app.get("/api/stores", async (_req, res) => {
    try {
      const list = await storage.listStores();
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/stores", authenticateToken, isAdmin, async (req, res) => {
    try {
      const data = insertStoreSchema.parse(req.body);
      const store = await storage.createStore(data);
      res.json(store);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put("/api/stores/:id", authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const storeId = String(req.params.id);
      const existing = await storage.getStore(storeId);
      if (!existing) return res.status(404).json({ message: "Store not found" });
      const isOwner = existing.ownerId === user.id;
      if (!isOwner && user.role !== 'admin') {
        return res.status(403).json({ message: "Forbidden" });
      }
      const store = await storage.updateStore(storeId, req.body);
      res.json(store);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // ─── PRODUCTS ────────────────────────────────────────────
  app.get("/api/products", async (req, res) => {
    try {
      const storeId = req.query.storeId as string | undefined;
      const list = await storage.listProducts(storeId);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/products", authenticateToken, async (req, res) => {
    try {
      const data = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(data);
      res.json(product);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put("/api/products/:id", authenticateToken, async (req, res) => {
    try {
      const product = await storage.updateProduct(String(String(req.params.id)), req.body);
      res.json(product);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.delete("/api/products/:id", authenticateToken, isAdmin, async (req, res) => {
    await storage.deleteProduct(String(req.params.id));
    res.sendStatus(204);
  });

  // ─── ORDERS ──────────────────────────────────────────────
  app.get("/api/orders", authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const list = await storage.listOrders({
        userId: user.id,
        role: user.role,
        storeId: req.query.storeId as string,
      });
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/orders", authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const body = req.body;
      const order = await storage.createOrder({
        customerId: user.id,
        storeId: body.storeId,
        storeName: body.storeName,
        total: body.total.toString(),
        status: "pending",
        address: body.address,
        note: body.note,
        items: body.items,
      });
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put("/api/orders/:id/status", authenticateToken, async (req, res) => {
    try {
      const order = await storage.updateOrderStatus(String(String(req.params.id)), req.body.status);
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put("/api/orders/:id/cancel", authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const order = await storage.getOrder(String(req.params.id));
      if (!order) return res.status(404).json({ message: "الطلب غير موجود" });
      // Admin can cancel any order, customer can only cancel their own pending orders
      if (user.role !== "admin" && order.customerId !== user.id) return res.sendStatus(403);
      const updated = await storage.updateOrderStatus(String(String(req.params.id)), "cancelled");
      res.json(updated);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // ─── DRIVER LOCATION ─────────────────────────────────────
  app.post("/api/driver/location", authenticateToken, async (req, res) => {
    const user = (req as any).user;
    if (user.role !== "driver") return res.sendStatus(403);
    const { lat, lng } = req.body;
    if (!lat || !lng) return res.status(400).json({ message: "lat and lng required" });
    await storage.updateDriverLocation(user.id, lat.toString(), lng.toString());
    res.sendStatus(200);
  });

  app.get("/api/driver/location/:orderId", authenticateToken, async (req, res) => {
    try {
      const location = await storage.getDriverForOrder(String(req.params.orderId));
      if (!location) return res.status(404).json({ message: "موقع المندوب غير متاح" });
      res.json({ lat: location.lat, lng: location.lng, updatedAt: location.updatedAt });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ─── STATS (admin) ───────────────────────────────────────
  app.get("/api/stats", authenticateToken, isAdmin, async (_req, res) => {
    try {
      const [allUsers, allStores, allOrders] = await Promise.all([
        storage.listUsers(),
        storage.listStores(),
        storage.listOrders(),
      ]);
      const revenue = allOrders
        .filter(o => o.status === "delivered")
        .reduce((s, o) => s + parseFloat(o.total as string), 0);
      res.json({
        totalUsers: allUsers.length,
        totalStores: allStores.length,
        totalOrders: allOrders.length,
        revenue: revenue.toFixed(2),
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
